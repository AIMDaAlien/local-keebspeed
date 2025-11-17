/**
 * Application constants
 * Based on research thresholds and performance targets
 */

// Performance targets
export const PERFORMANCE = {
  INPUT_LATENCY_MS: 16, // <16ms target
  TARGET_FPS: 60,
  CACHE_LOAD_MS: 100,
  DB_QUERY_MS: 5,
} as const;

// Key introduction order (home row first, then by frequency)
export const KEY_INTRODUCTION_ORDER = [
  // Home row (Week 1)
  'a', 's', 'd', 'f', 'j', 'k', 'l', ';',
  // Top row most frequent
  'e', 't', 'o', 'i', 'u', 'r', 'w', 'q', 'p', 'y',
  // Bottom row
  'n', 'h', 'g', 'c', 'v', 'b', 'm', 'x', 'z',
] as const;

// Session defaults
export const SESSION_DEFAULTS = {
  MIN_DURATION_MIN: 15,
  MAX_DURATION_MIN: 20,
  TARGET_WPM: 35,
  MIN_ACCURACY: 0.95,
  MIN_SAMPLES: 20,
} as const;

// Buffer sizes for performance
export const BUFFER_SIZES = {
  KEYSTROKE_BUFFER: 10000, // circular buffer size
  SESSION_HISTORY: 100, // keep last N sessions in memory
} as const;

export default {
  PERFORMANCE,
  KEY_INTRODUCTION_ORDER,
  SESSION_DEFAULTS,
  BUFFER_SIZES,
};
