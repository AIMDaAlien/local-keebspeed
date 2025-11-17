/**
 * Data export/import for user data portability
 * Privacy-first: all data stays local, but users can backup/migrate
 */
import { getDB } from './db';
import type { Session, KeyStats, UserProfile, AppSettings } from '@/types';

interface ExportData {
  version: number;
  exportDate: string;
  user: UserProfile;
  settings: AppSettings;
  sessions: Session[];
  keyStats: KeyStats[];
}

/**
 * Export all user data as JSON string
 * Timestamps converted to ISO strings for portability
 */
export const exportAllData = async (userId: string): Promise<string> => {
  const db = await getDB();
  
  // Fetch all data in parallel
  const [user, settings, sessions, keyStatsRaw] = await Promise.all([
    db.get('users', userId),
    db.get('settings', userId),
    db.getAllFromIndex('sessions', 'by-userId', userId),
    db.getAllFromIndex('keyStats', 'by-userId', userId)
  ]);
  
  if (!user) {
    throw new Error(`User ${userId} not found`);
  }
  
  // Remove internal IDs and userId from keyStats
  const keyStats: KeyStats[] = keyStatsRaw.map(({ userId: _, id: __, ...stats }) => ({
    ...stats,
    lastPracticed: stats.lastPracticed,
    introduced: stats.introduced
  }));
  
  const exportData: ExportData = {
    version: 1,
    exportDate: new Date().toISOString(),
    user,
    settings: settings || {
      theme: 'dark',
      soundEnabled: true,
      showKeyboard: true,
      showHands: false,
      targetWPM: 35,
      language: 'en',
      fontSize: 'medium'
    },
    sessions,
    keyStats
  };
  
  return JSON.stringify(exportData, null, 2);
};

/**
 * Import data from JSON string
 * Validates data before importing, merges with existing data
 */
export const importData = async (jsonString: string, mode: 'merge' | 'replace' = 'merge'): Promise<void> => {
  let data: ExportData;
  
  try {
    data = JSON.parse(jsonString);
  } catch (error) {
    throw new Error('Invalid JSON format');
  }
  
  // Validate structure
  if (!data.version || !data.user) {
    throw new Error('Invalid export data format');
  }
  
  if (data.version !== 1) {
    throw new Error(`Unsupported export version: ${data.version}`);
  }
  
  const db = await getDB();
  const userId = data.user.id;
  
  // If replace mode, delete existing data first
  if (mode === 'replace') {
    const tx = db.transaction(['users', 'sessions', 'keyStats', 'settings'], 'readwrite');
    
    await Promise.all([
      tx.objectStore('users').delete(userId),
      (async () => {
        const sessions = await tx.objectStore('sessions').index('by-userId').getAllKeys(userId);
        await Promise.all(sessions.map(key => tx.objectStore('sessions').delete(key)));
      })(),
      (async () => {
        const keyStats = await tx.objectStore('keyStats').index('by-userId').getAllKeys(userId);
        await Promise.all(keyStats.map(key => tx.objectStore('keyStats').delete(key)));
      })(),
      tx.objectStore('settings').delete(userId),
      tx.done
    ]);
  }
  
  // Import data
  const tx = db.transaction(['users', 'sessions', 'keyStats', 'settings'], 'readwrite');
  
  // Convert ISO strings back to Date objects
  const userWithDates: UserProfile = {
    ...data.user,
    createdAt: new Date(data.user.createdAt),
    lastSession: new Date(data.user.lastSession)
  };
  
  const sessionsWithDates: Session[] = data.sessions.map(session => ({
    ...session,
    timestamp: new Date(session.timestamp),
    keyStats: session.keyStats.map(ks => ({
      ...ks,
      lastPracticed: new Date(ks.lastPracticed),
      introduced: new Date(ks.introduced)
    }))
  }));
  
  const keyStatsWithDates: KeyStats[] = data.keyStats.map(ks => ({
    ...ks,
    lastPracticed: new Date(ks.lastPracticed),
    introduced: new Date(ks.introduced)
  }));
  
  await Promise.all([
    tx.objectStore('users').put(userWithDates),
    tx.objectStore('settings').put({ ...data.settings, userId }),
    ...sessionsWithDates.map(session => tx.objectStore('sessions').put(session)),
    ...keyStatsWithDates.map(stats => 
      tx.objectStore('keyStats').put({
        ...stats,
        userId,
        id: `${userId}-${stats.letter}`
      })
    ),
    tx.done
  ]);
};

/**
 * Download export data as file
 */
export const downloadExport = async (userId: string, filename?: string): Promise<void> => {
  const data = await exportAllData(userId);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `typinglab-export-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/**
 * Parse imported file
 */
export const parseImportFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        resolve(result);
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsText(file);
  });
};
