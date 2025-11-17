/**
 * High-performance keystroke tracker
 * Target: <16ms input latency, handle 200+ WPM (333ms per char)
 * 
 * Performance optimizations:
 * - Circular buffer (pre-allocated, O(1) writes)
 * - Zero allocations in hot path
 * - Passive event listeners
 * - Deferred UI updates via rAF
 */

import type { KeystrokeEvent } from '@/types';

const BUFFER_SIZE = 10000; // Pre-allocate for 10k keystrokes

export class KeystrokeTracker {
  private buffer: KeystrokeEvent[];
  private bufferIndex: number = 0;
  private targetText: string = '';
  private currentIndex: number = 0;
  private startTime: number = 0;
  private isActive: boolean = false;
  
  // Statistics (updated incrementally)
  private correctCount: number = 0;
  private errorCount: number = 0;
  private backspaceCount: number = 0;
  
  constructor() {
    // Pre-allocate circular buffer (avoid allocations during typing)
    this.buffer = new Array(BUFFER_SIZE);
    for (let i = 0; i < BUFFER_SIZE; i++) {
      this.buffer[i] = {
        key: '',
        timestamp: 0,
        isCorrect: false,
        isBackspace: false,
        expectedKey: ''
      };
    }
  }
  
  /**
   * Initialize new session
   */
  start(targetText: string): void {
    this.targetText = targetText;
    this.currentIndex = 0;
    this.bufferIndex = 0;
    this.correctCount = 0;
    this.errorCount = 0;
    this.backspaceCount = 0;
    this.startTime = performance.now();
    this.isActive = true;
  }
  
  /**
   * Record keystroke (HOT PATH - must be <1ms)
   * No allocations, minimal logic
   */
  recordKey(key: string): void {
    if (!this.isActive) return;
    
    const timestamp = performance.now();
    const expectedKey = this.targetText[this.currentIndex];
    const isBackspace = key === 'Backspace';
    
    // Write to circular buffer (O(1))
    const event = this.buffer[this.bufferIndex % BUFFER_SIZE];
    event.key = key;
    event.timestamp = timestamp;
    event.expectedKey = expectedKey || '';
    event.isBackspace = isBackspace;
    
    if (isBackspace) {
      this.backspaceCount++;
      this.currentIndex = Math.max(0, this.currentIndex - 1);
      event.isCorrect = false;
    } else {
      event.isCorrect = key === expectedKey;
      
      if (event.isCorrect) {
        this.correctCount++;
        this.currentIndex++;
      } else {
        this.errorCount++;
      }
    }
    
    this.bufferIndex++;
    
    // Check if completed
    if (this.currentIndex >= this.targetText.length) {
      this.isActive = false;
    }
  }
  
  /**
   * Get current progress (called from rAF, not hot path)
   */
  getProgress(): {
    currentIndex: number;
    totalLength: number;
    completionRate: number;
  } {
    return {
      currentIndex: this.currentIndex,
      totalLength: this.targetText.length,
      completionRate: this.targetText.length > 0 
        ? this.currentIndex / this.targetText.length 
        : 0
    };
  }
  
  /**
   * Get real-time statistics (batched, called from rAF)
   */
  getStats(): {
    correctCount: number;
    errorCount: number;
    backspaceCount: number;
    totalKeystrokes: number;
    accuracy: number;
    timeElapsed: number;
    isActive: boolean;
    isComplete: boolean;
  } {
    const timeElapsed = performance.now() - this.startTime;
    const totalKeystrokes = this.bufferIndex;
    const accuracy = totalKeystrokes > 0 
      ? this.correctCount / (this.correctCount + this.errorCount) 
      : 0;
    
    return {
      correctCount: this.correctCount,
      errorCount: this.errorCount,
      backspaceCount: this.backspaceCount,
      totalKeystrokes,
      accuracy,
      timeElapsed,
      isActive: this.isActive,
      isComplete: this.currentIndex >= this.targetText.length
    };
  }
  
  /**
   * Get events in range (for analysis)
   */
  getEvents(start: number = 0, end?: number): KeystrokeEvent[] {
    const actualEnd = Math.min(end ?? this.bufferIndex, this.bufferIndex);
    const events: KeystrokeEvent[] = [];
    
    for (let i = start; i < actualEnd; i++) {
      const idx = i % BUFFER_SIZE;
      events.push({ ...this.buffer[idx] });
    }
    
    return events;
  }
  
  /**
   * Get per-key timing statistics
   */
  getKeyTimings(): Map<string, { count: number; totalTime: number; meanTime: number }> {
    const timings = new Map<string, { count: number; totalTime: number; meanTime: number }>();
    
    let prevTimestamp = this.startTime;
    
    for (let i = 0; i < this.bufferIndex; i++) {
      const event = this.buffer[i % BUFFER_SIZE];
      
      if (event.isBackspace || !event.isCorrect) {
        prevTimestamp = event.timestamp;
        continue;
      }
      
      const timeDiff = event.timestamp - prevTimestamp;
      const key = event.key;
      
      const existing = timings.get(key);
      if (existing) {
        existing.count++;
        existing.totalTime += timeDiff;
        existing.meanTime = existing.totalTime / existing.count;
      } else {
        timings.set(key, {
          count: 1,
          totalTime: timeDiff,
          meanTime: timeDiff
        });
      }
      
      prevTimestamp = event.timestamp;
    }
    
    return timings;
  }
  
  /**
   * Get bigram timings (transition speed between keys)
   */
  getBigramTimings(): Map<string, { count: number; totalTime: number; meanTime: number }> {
    const bigrams = new Map<string, { count: number; totalTime: number; meanTime: number }>();
    
    let prevEvent: KeystrokeEvent | null = null;
    
    for (let i = 0; i < this.bufferIndex; i++) {
      const event = this.buffer[i % BUFFER_SIZE];
      
      if (event.isBackspace || !event.isCorrect) {
        prevEvent = null;
        continue;
      }
      
      if (prevEvent && prevEvent.isCorrect) {
        const bigram = prevEvent.key + event.key;
        const timeDiff = event.timestamp - prevEvent.timestamp;
        
        const existing = bigrams.get(bigram);
        if (existing) {
          existing.count++;
          existing.totalTime += timeDiff;
          existing.meanTime = existing.totalTime / existing.count;
        } else {
          bigrams.set(bigram, {
            count: 1,
            totalTime: timeDiff,
            meanTime: timeDiff
          });
        }
      }
      
      prevEvent = event;
    }
    
    return bigrams;
  }
  
  /**
   * Pause session
   */
  pause(): void {
    this.isActive = false;
  }
  
  /**
   * Resume session
   */
  resume(): void {
    this.isActive = true;
  }
  
  /**
   * Reset tracker
   */
  reset(): void {
    this.bufferIndex = 0;
    this.currentIndex = 0;
    this.correctCount = 0;
    this.errorCount = 0;
    this.backspaceCount = 0;
    this.isActive = false;
  }
}
