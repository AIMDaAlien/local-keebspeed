/**
 * Core type definitions for TypingLab
 * Based on Perplexity research data (Nov 2025)
 */

// Keystroke tracking
export interface KeystrokeEvent {
  key: string;
  timestamp: number; // performance.now() in milliseconds
  isCorrect: boolean;
  isBackspace: boolean;
  expectedKey: string;
}

// Per-key statistics (research-backed thresholds)
export interface KeyStats {
  letter: string;
  attempts: number;
  errors: number;
  totalTime: number; // cumulative milliseconds
  meanTime: number; // average ms per keystroke
  stdDevTime: number; // consistency measure
  lastPracticed: Date;
  introduced: Date;
  confidence: number; // 0-1 scale: (wpm - 12) / (35 - 12)
  wpm: number; // key-specific WPM
  accuracy: number; // 0-1 scale
}

// Bigram tracking for transition speed
export interface BigramStats {
  bigram: string; // e.g., "th", "he"
  count: number;
  totalTime: number;
  meanTime: number;
}

// User profile and progress
export interface UserProfile {
  id: string;
  targetWPM: number; // default: 35 WPM (research threshold)
  currentLevel: number; // 0-100 progression scale
  activeLetters: string[]; // letters currently in rotation
  masteredLetters: string[]; // letters meeting all thresholds
  createdAt: Date;
  lastSession: Date;
}

// Practice session record
export interface Session {
  id: string;
  userId: string;
  timestamp: Date;
  duration: number; // milliseconds
  grossWPM: number; // raw speed
  netWPM: number; // adjusted for errors
  accuracy: number; // 0-1 scale
  keyStats: KeyStats[]; // per-key performance this session
  bigramStats: BigramStats[];
  text: string; // what was typed
  targetText: string; // what should have been typed
  errorCount: number;
  completionRate: number; // 0-1 (did they finish?)
}

// Lesson configuration
export interface LessonConfig {
  targetLetters: string[]; // 3-7 letters for this lesson
  wordCount: number; // number of words to generate
  length: 'short' | 'medium' | 'mixed'; // word length preference
  difficulty: number; // 0-1 scale
  estimatedDuration: number; // seconds
}

// Generated lesson
export interface Lesson {
  id: string;
  config: LessonConfig;
  text: string; // generated pseudo-words
  createdAt: Date;
}

// Settings
export interface AppSettings {
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  showKeyboard: boolean;
  showHands: boolean;
  targetWPM: number;
  language: 'en'; // future: support more languages
  fontSize: 'small' | 'medium' | 'large';
}

// Performance metrics (real-time during typing)
export interface LiveMetrics {
  currentWPM: number;
  currentAccuracy: number;
  timeElapsed: number; // seconds
  charactersTyped: number;
  errorsCount: number;
  isActive: boolean;
}

// Confidence threshold constants (from research)
export const THRESHOLDS = {
  MIN_WPM: 12, // beginner baseline
  TARGET_WPM: 35, // unlock new key threshold
  MIN_ACCURACY: 0.95, // 95% accuracy required
  MIN_SAMPLES: 20, // minimum attempts before unlock
  CONFIDENCE_UNLOCK: 1.0, // normalized confidence to unlock
  SESSION_LENGTH_MIN: 15, // optimal session length (minutes)
  SESSION_LENGTH_MAX: 20
} as const;

// WPM calculation (research formula)
export const calculateWPM = (keystrokes: number, timeMs: number): number => {
  const minutes = timeMs / 60000;
  return (keystrokes / 5) / minutes; // standard word = 5 characters
};

export const calculateNetWPM = (
  keystrokes: number, 
  errors: number, 
  timeMs: number
): number => {
  const minutes = timeMs / 60000;
  return ((keystrokes - errors * 5) / 5) / minutes;
};

// Confidence scoring (keybr formula from research)
export const calculateConfidence = (keyWPM: number): number => {
  return Math.max(0, Math.min(1, 
    (keyWPM - THRESHOLDS.MIN_WPM) / (THRESHOLDS.TARGET_WPM - THRESHOLDS.MIN_WPM)
  ));
};
