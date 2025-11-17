/**
 * WPM and accuracy metrics calculations
 * Research-backed formulas from Perplexity data
 */

import type { KeystrokeEvent } from '@/types';
import { THRESHOLDS } from '@/types';

/**
 * Calculate Gross WPM (raw speed, no error adjustment)
 * Formula: (Total Keystrokes / 5) / (Time in Minutes)
 */
export const calculateGrossWPM = (totalKeystrokes: number, timeMs: number): number => {
  if (timeMs === 0) return 0;
  const minutes = timeMs / 60000;
  return (totalKeystrokes / 5) / minutes;
};

/**
 * Calculate Net WPM (adjusted for errors)
 * Formula: ((Total Keystrokes - Uncorrected Errors × 5) / 5) / Time
 * Only uncorrected errors count (corrected via backspace don't penalize)
 */
export const calculateNetWPM = (
  totalKeystrokes: number,
  uncorrectedErrors: number,
  timeMs: number
): number => {
  if (timeMs === 0) return 0;
  const minutes = timeMs / 60000;
  const adjustedKeystrokes = Math.max(0, totalKeystrokes - (uncorrectedErrors * 5));
  return (adjustedKeystrokes / 5) / minutes;
};

/**
 * Calculate accuracy percentage
 * Formula: (Correct Keystrokes / Total Keystrokes) × 100
 */
export const calculateAccuracy = (correctCount: number, totalCount: number): number => {
  if (totalCount === 0) return 0;
  return (correctCount / totalCount);
};

/**
 * Calculate Characters Per Minute (CPM)
 */
export const calculateCPM = (wpm: number): number => {
  return wpm * 5;
};

/**
 * Calculate Keystrokes Per Hour (KPH)
 */
export const calculateKPH = (wpm: number): number => {
  return wpm * 5 * 60;
};

/**
 * Calculate Keystrokes Per Character (KSPC)
 * Measures typing efficiency (includes corrections)
 * Average: 1.17 (includes backspaces for corrections)
 */
export const calculateKSPC = (totalKeystrokes: number, correctCharacters: number): number => {
  if (correctCharacters === 0) return 0;
  return totalKeystrokes / correctCharacters;
};

/**
 * Calculate confidence score for a key (keybr formula)
 * Formula: (key_wpm - 12) / (35 - 12), clamped [0, 1]
 * 
 * 12 WPM = 0.0 (beginner baseline)
 * 35 WPM = 1.0 (proficient, unlock threshold)
 */
export const calculateConfidence = (keyWPM: number): number => {
  return Math.max(0, Math.min(1, 
    (keyWPM - THRESHOLDS.MIN_WPM) / (THRESHOLDS.TARGET_WPM - THRESHOLDS.MIN_WPM)
  ));
};

/**
 * Calculate WPM for specific key based on mean time
 * Key WPM = (60000ms / mean_time_per_key) / 5
 */
export const calculateKeyWPM = (meanTimeMs: number): number => {
  if (meanTimeMs === 0) return 0;
  const charsPerMinute = 60000 / meanTimeMs;
  return charsPerMinute / 5; // Standard word = 5 characters
};

/**
 * Determine error types from events
 */
export interface ErrorAnalysis {
  substitutions: number; // Wrong key pressed
  omissions: number; // Character skipped
  insertions: number; // Extra character added
  totalErrors: number;
  errorRate: number; // Percentage of total characters
}

export const analyzeErrors = (
  events: KeystrokeEvent[],
  targetText: string
): ErrorAnalysis => {
  let substitutions = 0;
  let omissions = 0;
  let insertions = 0;
  
  let targetIndex = 0;
  
  for (const event of events) {
    if (event.isBackspace) continue;
    
    const expected = targetText[targetIndex];
    
    if (!expected) {
      // Typed beyond target text (insertion)
      insertions++;
    } else if (event.key !== expected) {
      // Wrong key (substitution)
      substitutions++;
    }
    
    if (event.isCorrect) {
      targetIndex++;
    }
  }
  
  // Check for omissions (characters in target not reached)
  omissions = Math.max(0, targetText.length - targetIndex);
  
  const totalErrors = substitutions + omissions + insertions;
  const errorRate = targetText.length > 0 ? totalErrors / targetText.length : 0;
  
  return {
    substitutions,
    omissions,
    insertions,
    totalErrors,
    errorRate
  };
};

/**
 * Calculate consistency score (inverse of std deviation)
 * Higher = more consistent timing
 */
export const calculateConsistency = (times: number[]): number => {
  if (times.length < 2) return 1;
  
  const mean = times.reduce((sum, t) => sum + t, 0) / times.length;
  const variance = times.reduce((sum, t) => sum + Math.pow(t - mean, 2), 0) / times.length;
  const stdDev = Math.sqrt(variance);
  
  // Normalize: lower std dev = higher consistency
  // Use coefficient of variation (CV = stdDev / mean)
  const cv = mean > 0 ? stdDev / mean : 0;
  return Math.max(0, 1 - cv);
};

/**
 * Estimate skill level based on WPM and accuracy
 */
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert' | 'professional';

export const getSkillLevel = (wpm: number, accuracy: number): SkillLevel => {
  if (wpm < 40) return 'beginner';
  if (wpm < 60) return 'intermediate';
  if (wpm < 80) return 'advanced';
  if (wpm < 100) return 'expert';
  return 'professional';
};

/**
 * Calculate progress toward next milestone
 */
export const getProgressToNextLevel = (wpm: number, accuracy: number): {
  currentLevel: SkillLevel;
  nextLevel: SkillLevel | null;
  progress: number; // 0-1
  wpmNeeded: number;
} => {
  const current = getSkillLevel(wpm, accuracy);
  
  const milestones: Record<SkillLevel, { max: number; next: SkillLevel | null }> = {
    beginner: { max: 40, next: 'intermediate' },
    intermediate: { max: 60, next: 'advanced' },
    advanced: { max: 80, next: 'expert' },
    expert: { max: 100, next: 'professional' },
    professional: { max: Infinity, next: null }
  };
  
  const milestone = milestones[current];
  const previous = current === 'beginner' ? 0 : 
                   current === 'intermediate' ? 40 :
                   current === 'advanced' ? 60 :
                   current === 'expert' ? 80 : 100;
  
  const progress = milestone.max === Infinity ? 1 :
                   (wpm - previous) / (milestone.max - previous);
  
  return {
    currentLevel: current,
    nextLevel: milestone.next,
    progress: Math.min(1, Math.max(0, progress)),
    wpmNeeded: milestone.max === Infinity ? 0 : Math.max(0, milestone.max - wpm)
  };
};
