/**
 * CRUD operations for TypingLab database
 * Type-safe, performance-optimized queries
 */
import { getDB } from './db';
import type { Session, KeyStats, UserProfile, AppSettings } from '@/types';

// ==================== USER OPERATIONS ====================

export const createUser = async (profile: UserProfile): Promise<void> => {
  const db = await getDB();
  await db.put('users', profile);
};

export const getUserProfile = async (userId: string): Promise<UserProfile | undefined> => {
  const db = await getDB();
  return db.get('users', userId);
};

export const updateUserProfile = async (profile: Partial<UserProfile> & { id: string }): Promise<void> => {
  const db = await getDB();
  const existing = await db.get('users', profile.id);
  
  if (!existing) {
    throw new Error(`User ${profile.id} not found`);
  }
  
  const updated: UserProfile = { ...existing, ...profile };
  await db.put('users', updated);
};

export const deleteUser = async (userId: string): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction(['users', 'sessions', 'keyStats', 'settings'], 'readwrite');
  
  // Delete user and all related data
  await Promise.all([
    tx.objectStore('users').delete(userId),
    // Delete all sessions for this user
    (async () => {
      const sessions = await tx.objectStore('sessions').index('by-userId').getAllKeys(userId);
      await Promise.all(sessions.map(key => tx.objectStore('sessions').delete(key)));
    })(),
    // Delete all key stats for this user
    (async () => {
      const keyStats = await tx.objectStore('keyStats').index('by-userId').getAllKeys(userId);
      await Promise.all(keyStats.map(key => tx.objectStore('keyStats').delete(key)));
    })(),
    tx.objectStore('settings').delete(userId),
    tx.done
  ]);
};

// ==================== SESSION OPERATIONS ====================

export const saveSession = async (session: Session): Promise<void> => {
  const db = await getDB();
  const startTime = performance.now();
  
  await db.put('sessions', session);
  
  const elapsed = performance.now() - startTime;
  if (elapsed > 5) {
    console.warn(`Slow session save: ${elapsed.toFixed(2)}ms`);
  }
};

export const getSessionHistory = async (
  userId: string, 
  limit: number = 50,
  offset: number = 0
): Promise<Session[]> => {
  const db = await getDB();
  
  // Get sessions ordered by timestamp (newest first)
  const allSessions = await db.getAllFromIndex('sessions', 'by-userId', userId);
  
  // Sort by timestamp descending
  allSessions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  
  return allSessions.slice(offset, offset + limit);
};

export const getSessionById = async (sessionId: string): Promise<Session | undefined> => {
  const db = await getDB();
  return db.get('sessions', sessionId);
};

export const getRecentSessions = async (userId: string, days: number = 7): Promise<Session[]> => {
  const db = await getDB();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  const allSessions = await db.getAllFromIndex('sessions', 'by-userId', userId);
  
  return allSessions
    .filter(session => session.timestamp >= cutoffDate)
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};

export const getSessionStats = async (userId: string) => {
  const sessions = await db.getAllFromIndex('sessions', 'by-userId', userId);
  
  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      totalTime: 0,
      averageWPM: 0,
      averageAccuracy: 0,
      bestWPM: 0,
      bestAccuracy: 0
    };
  }
  
  const totalTime = sessions.reduce((sum, s) => sum + s.duration, 0);
  const averageWPM = sessions.reduce((sum, s) => sum + s.netWPM, 0) / sessions.length;
  const averageAccuracy = sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length;
  const bestWPM = Math.max(...sessions.map(s => s.netWPM));
  const bestAccuracy = Math.max(...sessions.map(s => s.accuracy));
  
  return {
    totalSessions: sessions.length,
    totalTime,
    averageWPM: Math.round(averageWPM * 10) / 10,
    averageAccuracy: Math.round(averageAccuracy * 1000) / 10, // as percentage
    bestWPM: Math.round(bestWPM),
    bestAccuracy: Math.round(bestAccuracy * 1000) / 10
  };
};

// ==================== KEY STATS OPERATIONS ====================

export const saveKeyStats = async (userId: string, stats: KeyStats): Promise<void> => {
  const db = await getDB();
  const key = `${userId}-${stats.letter}`;
  
  await db.put('keyStats', {
    ...stats,
    userId,
    id: key
  });
};

export const bulkSaveKeyStats = async (userId: string, statsArray: KeyStats[]): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction('keyStats', 'readwrite');
  
  await Promise.all([
    ...statsArray.map(stats => 
      tx.store.put({
        ...stats,
        userId,
        id: `${userId}-${stats.letter}`
      })
    ),
    tx.done
  ]);
};

export const getKeyStats = async (userId: string, letter: string): Promise<KeyStats | undefined> => {
  const db = await getDB();
  const key = `${userId}-${letter}`;
  const result = await db.get('keyStats', key);
  
  if (!result) return undefined;
  
  // Remove userId before returning
  const { userId: _, ...keyStats } = result;
  return keyStats as KeyStats;
};

export const getAllKeyStats = async (userId: string): Promise<KeyStats[]> => {
  const db = await getDB();
  const results = await db.getAllFromIndex('keyStats', 'by-userId', userId);
  
  // Remove userId from each result
  return results.map(({ userId: _, ...stats }) => stats as KeyStats);
};

export const getWeakestKeys = async (userId: string, limit: number = 5): Promise<KeyStats[]> => {
  const allStats = await getAllKeyStats(userId);
  
  return allStats
    .sort((a, b) => a.confidence - b.confidence)
    .slice(0, limit);
};

// ==================== SETTINGS OPERATIONS ====================

export const saveSettings = async (userId: string, settings: AppSettings): Promise<void> => {
  const db = await getDB();
  await db.put('settings', { ...settings, userId });
};

export const getSettings = async (userId: string): Promise<AppSettings | undefined> => {
  const db = await getDB();
  const result = await db.get('settings', userId);
  
  if (!result) return undefined;
  
  const { userId: _, ...settings } = result;
  return settings as AppSettings;
};

export const getOrCreateSettings = async (userId: string): Promise<AppSettings> => {
  let settings = await getSettings(userId);
  
  if (!settings) {
    settings = {
      theme: 'dark',
      soundEnabled: true,
      showKeyboard: true,
      showHands: false,
      targetWPM: 35,
      language: 'en',
      fontSize: 'medium'
    };
    await saveSettings(userId, settings);
  }
  
  return settings;
};
