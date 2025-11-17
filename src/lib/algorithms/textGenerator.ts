/**
 * Phonetic text generator for typing practice
 * Generates pronounceable pseudo-words using bigram/trigram chains
 * 
 * Based on research: Wuggy-style n-gram chaining with phonotactic validation
 */

import ngramData from '@/data/ngrams.json';
import phonotactics from '@/data/phonotactics.json';
import type { LessonConfig } from '@/types';

// Pre-process n-gram data for faster lookups
const bigramMap = new Map(ngramData.bigrams.map(b => [b.pair, b.frequency]));
const trigramMap = new Map(ngramData.trigrams.map(t => [t.triple, t.frequency]));

/**
 * Check if letter combination is phonotactically legal
 */
const isPhonLegal = (sequence: string, position: 'initial' | 'final' | 'anywhere'): boolean => {
  const lower = sequence.toLowerCase();
  
  // Check position-specific illegal combinations
  if (position === 'initial' && phonotactics.illegal_initial.some(ill => lower.startsWith(ill))) {
    return false;
  }
  
  if (position === 'final' && phonotactics.illegal_final.some(ill => lower.endsWith(ill))) {
    return false;
  }
  
  // Check universal illegal patterns
  if (phonotactics.illegal_anywhere.some(ill => lower.includes(ill))) {
    return false;
  }
  
  return true;
};

/**
 * Weighted random selection from frequency table
 */
const weightedRandom = <T extends { frequency: number }>(items: T[]): T => {
  const totalWeight = items.reduce((sum, item) => sum + item.frequency, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    random -= item.frequency;
    if (random <= 0) {
      return item;
    }
  }
  
  return items[items.length - 1]!; // Fallback
};

/**
 * Get bigrams starting with specific letter
 */
const getBigramsStartingWith = (letter: string): typeof ngramData.bigrams => {
  return ngramData.bigrams.filter(b => b.pair.startsWith(letter.toLowerCase()));
};

/**
 * Get trigrams containing specific letters
 */
const getTrigramsWithLetters = (letters: string[]): typeof ngramData.trigrams => {
  const letterSet = new Set(letters.map(l => l.toLowerCase()));
  return ngramData.trigrams.filter(t => 
    t.triple.split('').every(char => letterSet.has(char))
  );
};

/**
 * Generate single pseudo-word using Markov chain
 */
const generateWord = (
  targetLetters: string[],
  minLength: number = 3,
  maxLength: number = 8
): string => {
  const targetSet = new Set(targetLetters.map(l => l.toLowerCase()));
  const targetLength = minLength + Math.floor(Math.random() * (maxLength - minLength + 1));
  
  // Start with random letter from target set
  let word = targetLetters[Math.floor(Math.random() * targetLetters.length)]!.toLowerCase();
  
  let attempts = 0;
  const MAX_ATTEMPTS = 50;
  
  while (word.length < targetLength && attempts < MAX_ATTEMPTS) {
    attempts++;
    
    // Get valid continuations (bigrams starting with last letter)
    const lastChar = word[word.length - 1]!;
    const candidates = getBigramsStartingWith(lastChar)
      .filter(b => {
        const nextChar = b.pair[1]!;
        // Prefer letters from target set, but allow others occasionally
        const isTarget = targetSet.has(nextChar);
        const allowNonTarget = Math.random() < 0.3; // 30% chance of non-target letter
        return isTarget || allowNonTarget;
      });
    
    if (candidates.length === 0) {
      // No valid continuation, start new word
      break;
    }
    
    const selected = weightedRandom(candidates);
    const nextChar = selected.pair[1]!;
    
    // Check phonotactic legality
    const testWord = word + nextChar;
    const position = word.length === 0 ? 'initial' : 
                    testWord.length >= targetLength - 1 ? 'final' : 'anywhere';
    
    if (isPhonLegal(testWord, position)) {
      word += nextChar;
    }
  }
  
  // Ensure minimum length with fallback
  if (word.length < minLength) {
    const fallback = targetLetters.slice(0, minLength).join('').toLowerCase();
    return fallback;
  }
  
  return word;
};

/**
 * Add vowels to consonant-heavy words (ensure pronounceability)
 */
const ensureVowels = (word: string): string => {
  const vowels = ['a', 'e', 'i', 'o', 'u'];
  const hasVowel = word.split('').some(char => vowels.includes(char));
  
  if (!hasVowel && word.length > 1) {
    // Insert vowel in middle
    const mid = Math.floor(word.length / 2);
    const vowel = vowels[Math.floor(Math.random() * vowels.length)]!;
    return word.slice(0, mid) + vowel + word.slice(mid);
  }
  
  return word;
};

/**
 * Generate lesson text with pseudo-words
 */
export const generateLessonText = (config: LessonConfig): string => {
  const words: string[] = [];
  
  // Determine word length distribution
  const lengthRanges = {
    short: { min: 3, max: 5 },
    medium: { min: 4, max: 7 },
    mixed: { min: 3, max: 8 }
  };
  
  const range = lengthRanges[config.length];
  
  // Generate words
  for (let i = 0; i < config.wordCount; i++) {
    let word = generateWord(config.targetLetters, range.min, range.max);
    word = ensureVowels(word);
    words.push(word);
  }
  
  return words.join(' ');
};

/**
 * Generate practice sentence (more structured)
 */
export const generatePracticeSentence = (
  targetLetters: string[],
  count: number = 10
): string => {
  // Use common sentence starters
  const starters = ['the', 'a', 'an', 'this', 'that', 'these', 'those'];
  const connectors = ['and', 'or', 'but', 'with', 'for', 'to'];
  
  const words: string[] = [];
  
  // Start with common word
  const targetSet = new Set(targetLetters.map(l => l.toLowerCase()));
  const validStarters = starters.filter(s => 
    s.split('').every(char => targetSet.has(char))
  );
  
  if (validStarters.length > 0) {
    words.push(validStarters[0]!);
  }
  
  // Generate remaining words
  while (words.length < count) {
    const word = generateWord(targetLetters, 3, 6);
    words.push(ensureVowels(word));
    
    // Occasionally add connector
    if (words.length > 3 && Math.random() < 0.2 && words.length < count - 1) {
      const validConnectors = connectors.filter(c => 
        c.split('').every(char => targetSet.has(char))
      );
      if (validConnectors.length > 0) {
        words.push(validConnectors[Math.floor(Math.random() * validConnectors.length)]!);
      }
    }
  }
  
  // Capitalize first letter and add period
  const sentence = words.map((w, i) => i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  return sentence + '.';
};

/**
 * Validate generated text (ensure it meets criteria)
 */
export const validateGeneratedText = (text: string, targetLetters: string[]): {
  isValid: boolean;
  coverage: number; // 0-1, what % of target letters are used
  avgWordLength: number;
  errors: string[];
} => {
  const words = text.split(' ').filter(w => w.length > 0);
  const errors: string[] = [];
  
  if (words.length === 0) {
    errors.push('No words generated');
    return { isValid: false, coverage: 0, avgWordLength: 0, errors };
  }
  
  // Check letter coverage
  const targetSet = new Set(targetLetters.map(l => l.toLowerCase()));
  const usedLetters = new Set<string>();
  
  for (const word of words) {
    for (const char of word.toLowerCase()) {
      usedLetters.add(char);
    }
    
    // Check for illegal patterns
    if (!isPhonLegal(word, 'initial')) {
      errors.push(`Word "${word}" has illegal initial cluster`);
    }
    if (!isPhonLegal(word, 'final')) {
      errors.push(`Word "${word}" has illegal final cluster`);
    }
  }
  
  const coverage = targetLetters.filter(l => usedLetters.has(l.toLowerCase())).length / targetLetters.length;
  const avgWordLength = text.replace(/\s+/g, '').length / words.length;
  
  if (coverage < 0.7) {
    errors.push(`Low letter coverage: ${(coverage * 100).toFixed(0)}%`);
  }
  
  return {
    isValid: errors.length === 0,
    coverage,
    avgWordLength,
    errors
  };
};

/**
 * Generate lesson with validation retry
 */
export const generateValidatedLesson = (config: LessonConfig, maxRetries: number = 3): {
  text: string;
  validation: ReturnType<typeof validateGeneratedText>;
} => {
  let bestAttempt = { text: '', validation: { isValid: false, coverage: 0, avgWordLength: 0, errors: ['No attempts'] } };
  
  for (let i = 0; i < maxRetries; i++) {
    const text = generateLessonText(config);
    const validation = validateGeneratedText(text, config.targetLetters);
    
    if (validation.isValid) {
      return { text, validation };
    }
    
    if (validation.coverage > bestAttempt.validation.coverage) {
      bestAttempt = { text, validation };
    }
  }
  
  // Return best attempt even if not perfectly valid
  return bestAttempt;
};
