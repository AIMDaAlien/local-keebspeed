/**
 * Adaptive lesson generation algorithm
 * Based on keybr.com approach from research
 * 
 * Key introduction strategy:
 * - Start with home row (asdf-jkl;)
 * - Unlock new keys when ALL active keys reach:
 *   - 35 WPM (target speed)
 *   - 95% accuracy
 *   - 20+ samples
 *   - Confidence ≥ 1.0
 */

import type { KeyStats, LessonConfig, Lesson } from '@/types';
import { THRESHOLDS, calculateConfidence } from '@/types';
import { calculateKeyWPM } from '../engine/metrics';

/**
 * English key frequency order (for progressive introduction)
 * Based on letter frequency in English corpus
 */
const KEY_INTRODUCTION_ORDER = [
  // Home row first (foundation)
  'a', 's', 'd', 'f', 'j', 'k', 'l', ';',
  // Most frequent letters next
  'e', 't', 'o', 'i', 'n',
  // Upper row
  'h', 'r', 's', 'p', 'u', 'y',
  // Bottom row
  'w', 'c', 'g', 'm', 'b',
  // Less frequent
  'v', 'k', 'x', 'q', 'z'
];

/**
 * Check if user is ready to unlock next key
 * ALL active keys must meet thresholds
 */
export const shouldUnlockNextKey = (activeKeyStats: KeyStats[]): boolean => {
  if (activeKeyStats.length === 0) {
    return true; // Start with initial keys
  }
  
  for (const stats of activeKeyStats) {
    // Check all criteria from research
    if (stats.wpm < THRESHOLDS.TARGET_WPM) return false;
    if (stats.accuracy < THRESHOLDS.MIN_ACCURACY) return false;
    if (stats.attempts < THRESHOLDS.MIN_SAMPLES) return false;
    if (stats.confidence < THRESHOLDS.CONFIDENCE_UNLOCK) return false;
  }
  
  return true;
};

/**
 * Get next key to introduce based on mastered keys
 */
export const getNextKeyToIntroduce = (masteredKeys: string[]): string | null => {
  for (const key of KEY_INTRODUCTION_ORDER) {
    if (!masteredKeys.includes(key)) {
      return key;
    }
  }
  
  return null; // All keys mastered!
};

/**
 * Get initial key set (home row)
 */
export const getInitialKeys = (): string[] => {
  return ['a', 's', 'd', 'f', 'j', 'k', 'l'];
};

/**
 * Calculate weighted key selection for lesson
 * Bias toward weaker keys (70% weak, 30% reinforcement)
 */
export const selectLessonKeys = (
  allKeyStats: KeyStats[],
  count: number = 5
): string[] => {
  if (allKeyStats.length === 0) {
    return getInitialKeys().slice(0, count);
  }
  
  // Sort by confidence (weakest first)
  const sorted = [...allKeyStats].sort((a, b) => a.confidence - b.confidence);
  
  // Take 70% from weakest keys
  const weakCount = Math.ceil(count * 0.7);
  const weakKeys = sorted.slice(0, weakCount).map(s => s.letter);
  
  // Take 30% from stronger keys for reinforcement
  const strongCount = count - weakCount;
  const strongKeys = sorted.slice(-strongCount).map(s => s.letter);
  
  return [...weakKeys, ...strongKeys];
};

/**
 * Generate lesson configuration based on user stats
 */
export const generateLessonConfig = (
  userStats: KeyStats[],
  targetDuration: number = 120 // seconds
): LessonConfig => {
  const activeKeys = userStats.filter(s => s.attempts > 0);
  
  // Determine key set for this lesson
  let targetLetters: string[];
  if (activeKeys.length === 0) {
    // First lesson - use initial keys
    targetLetters = getInitialKeys();
  } else if (shouldUnlockNextKey(activeKeys)) {
    // Ready to unlock next key
    const masteredKeys = activeKeys
      .filter(s => s.confidence >= THRESHOLDS.CONFIDENCE_UNLOCK)
      .map(s => s.letter);
    const nextKey = getNextKeyToIntroduce(masteredKeys);
    
    if (nextKey) {
      targetLetters = [...masteredKeys.slice(-6), nextKey];
    } else {
      // All keys unlocked, focus on weakest
      targetLetters = selectLessonKeys(activeKeys, 7);
    }
  } else {
    // Continue with current keys, focus on weakest
    targetLetters = selectLessonKeys(activeKeys, 5);
  }
  
  // Calculate word count based on target duration and estimated WPM
  const avgWPM = activeKeys.length > 0
    ? activeKeys.reduce((sum, s) => sum + s.wpm, 0) / activeKeys.length
    : 20; // Assume 20 WPM for beginners
  
  const estimatedWords = Math.ceil((avgWPM * targetDuration) / 60);
  
  // Calculate difficulty (0-1 scale)
  const avgConfidence = activeKeys.length > 0
    ? activeKeys.reduce((sum, s) => sum + s.confidence, 0) / activeKeys.length
    : 0;
  const difficulty = 1 - avgConfidence; // Lower confidence = higher difficulty
  
  return {
    targetLetters,
    wordCount: Math.max(20, estimatedWords),
    length: estimatedWords < 30 ? 'short' : estimatedWords < 50 ? 'medium' : 'mixed',
    difficulty,
    estimatedDuration: targetDuration
  };
};

/**
 * Update key statistics after session
 */
export const updateKeyStatsFromSession = (
  currentStats: KeyStats[],
  keyTimings: Map<string, { count: number; totalTime: number; meanTime: number }>,
  sessionAccuracy: number
): KeyStats[] => {
  const updated: KeyStats[] = [];
  const now = new Date();
  
  // Create map of existing stats
  const statsMap = new Map(currentStats.map(s => [s.letter, s]));
  
  // Update each key that was practiced
  for (const [letter, timing] of keyTimings.entries()) {
    const existing = statsMap.get(letter);
    const keyWPM = calculateKeyWPM(timing.meanTime);
    const confidence = calculateConfidence(keyWPM);
    
    if (existing) {
      // Update existing stats (running average)
      const totalAttempts = existing.attempts + timing.count;
      const newMeanTime = (existing.totalTime + timing.totalTime) / totalAttempts;
      const newWPM = calculateKeyWPM(newMeanTime);
      
      updated.push({
        ...existing,
        attempts: totalAttempts,
        totalTime: existing.totalTime + timing.totalTime,
        meanTime: newMeanTime,
        wpm: newWPM,
        confidence: calculateConfidence(newWPM),
        lastPracticed: now,
        // Update accuracy (weighted average)
        accuracy: (existing.accuracy * existing.attempts + sessionAccuracy * timing.count) / totalAttempts
      });
    } else {
      // New key introduction
      updated.push({
        letter,
        attempts: timing.count,
        errors: 0,
        totalTime: timing.totalTime,
        meanTime: timing.meanTime,
        stdDevTime: 0, // Calculate on next update with more data
        lastPracticed: now,
        introduced: now,
        confidence,
        wpm: keyWPM,
        accuracy: sessionAccuracy
      });
    }
  }
  
  // Keep stats for keys not practiced (with decay)
  for (const [letter, stats] of statsMap.entries()) {
    if (!keyTimings.has(letter)) {
      // Apply confidence decay for keys not practiced
      const daysSinceLastPractice = (now.getTime() - stats.lastPracticed.getTime()) / (1000 * 60 * 60 * 24);
      const decayFactor = Math.max(0.8, 1 - (daysSinceLastPractice * 0.02)); // 2% decay per day
      
      updated.push({
        ...stats,
        confidence: stats.confidence * decayFactor
      });
    }
  }
  
  return updated;
};

/**
 * Determine if session indicates fatigue
 * Declining performance suggests user should take break
 */
export const detectFatigue = (recentSessions: { wpm: number; accuracy: number }[]): boolean => {
  if (recentSessions.length < 3) return false;
  
  const recent = recentSessions.slice(-3);
  const baseline = recentSessions.slice(0, 3);
  
  const recentAvgWPM = recent.reduce((sum, s) => sum + s.wpm, 0) / recent.length;
  const baselineAvgWPM = baseline.reduce((sum, s) => sum + s.wpm, 0) / baseline.length;
  
  // Fatigue if performance dropped >15%
  return recentAvgWPM < baselineAvgWPM * 0.85;
};

/**
 * Get recommended practice schedule
 */
export const getRecommendedSchedule = (
  totalSessions: number,
  lastSessionDate: Date
): {
  shouldPracticeToday: boolean;
  recommendedDuration: number; // minutes
  message: string;
} => {
  const now = new Date();
  const hoursSinceLastSession = (now.getTime() - lastSessionDate.getTime()) / (1000 * 60 * 60);
  
  if (hoursSinceLastSession < 4) {
    return {
      shouldPracticeToday: false,
      recommendedDuration: 0,
      message: 'Take a break! Practice works best with rest between sessions.'
    };
  }
  
  if (hoursSinceLastSession < 24) {
    return {
      shouldPracticeToday: true,
      recommendedDuration: 15,
      message: 'Good timing for a short practice session.'
    };
  }
  
  if (hoursSinceLastSession < 48) {
    return {
      shouldPracticeToday: true,
      recommendedDuration: 20,
      message: 'Regular practice builds muscle memory. 20 minutes recommended.'
    };
  }
  
  return {
    shouldPracticeToday: true,
    recommendedDuration: 15,
    message: 'Welcome back! Start with a 15-minute warm-up session.'
  };
};
