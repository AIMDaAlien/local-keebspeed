import { useState, useCallback, useRef, useEffect } from 'react';
import type { LiveMetrics, KeystrokeEvent } from '@/types';
import { calculateWPM, calculateNetWPM } from '@/types';

interface UseTypingEngineOptions {
  targetText: string;
  onComplete?: (metrics: LiveMetrics) => void;
}

interface UseTypingEngineReturn {
  metrics: LiveMetrics;
  currentIndex: number;
  errors: KeystrokeEvent[];
  handleKeyDown: (e: KeyboardEvent) => void;
  reset: () => void;
  pause: () => void;
  resume: () => void;
  isPaused: boolean;
}

/**
 * High-performance typing engine hook
 * Target: <16ms input latency, handles 200+ WPM
 */
export const useTypingEngine = ({
  targetText,
  onComplete,
}: UseTypingEngineOptions): UseTypingEngineReturn => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [metrics, setMetrics] = useState<LiveMetrics>({
    currentWPM: 0,
    currentAccuracy: 100,
    timeElapsed: 0,
    charactersTyped: 0,
    errorsCount: 0,
    isActive: false,
  });
  const [isPaused, setIsPaused] = useState(false);
  const [errors, setErrors] = useState<KeystrokeEvent[]>([]);

  // Performance: Use refs for hot path data
  const startTimeRef = useRef<number | null>(null);
  const keystrokesRef = useRef<KeystrokeEvent[]>([]);
  const rafIdRef = useRef<number>();
  const timerIdRef = useRef<number>();

  // Update UI via requestAnimationFrame (vsync-aligned)
  const scheduleUIUpdate = useCallback(() => {
    if (rafIdRef.current) return; // Already scheduled

    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = undefined;

      if (!startTimeRef.current || isPaused) return;

      const now = performance.now();
      const elapsed = now - startTimeRef.current;
      const elapsedMinutes = elapsed / 60000;

      const totalKeystrokes = keystrokesRef.current.length;
      const errorCount = keystrokesRef.current.filter((k) => !k.isCorrect).length;
      const correctKeystrokes = totalKeystrokes - errorCount;

      const grossWPM = elapsedMinutes > 0 ? calculateWPM(totalKeystrokes, elapsed) : 0;
      const netWPM = elapsedMinutes > 0 ? calculateNetWPM(totalKeystrokes, errorCount, elapsed) : 0;
      const accuracy = totalKeystrokes > 0 ? (correctKeystrokes / totalKeystrokes) * 100 : 100;

      setMetrics({
        currentWPM: Math.round(netWPM),
        currentAccuracy: Math.round(accuracy * 10) / 10,
        timeElapsed: Math.round(elapsed / 1000),
        charactersTyped: totalKeystrokes,
        errorsCount: errorCount,
        isActive: true,
      });
    });
  }, [isPaused]);

  // High-priority keystroke handler (minimal work, <1ms target)
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Ignore if paused or completed
      if (isPaused || currentIndex >= targetText.length) return;

      // Filter out modifier keys and special keys
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key)) return;

      // Ignore IME composition
      if (e.isComposing) return;

      e.preventDefault(); // CRITICAL: reduces input latency

      const timestamp = performance.now();

      // Start timer on first keystroke
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
        setMetrics((prev) => ({ ...prev, isActive: true }));
      }

      // Handle backspace
      if (e.key === 'Backspace') {
        if (currentIndex > 0) {
          setCurrentIndex((prev) => prev - 1);
          keystrokesRef.current.pop(); // Remove last keystroke
        }
        scheduleUIUpdate();
        return;
      }

      // Record keystroke
      const expectedKey = targetText[currentIndex];
      const isCorrect = e.key === expectedKey;

      const keystroke: KeystrokeEvent = {
        key: e.key,
        timestamp,
        isCorrect,
        isBackspace: false,
        expectedKey,
      };

      keystrokesRef.current.push(keystroke);

      if (!isCorrect) {
        setErrors((prev) => [...prev, keystroke]);
      }

      // Advance cursor
      setCurrentIndex((prev) => prev + 1);

      // Check for completion
      if (currentIndex + 1 >= targetText.length) {
        if (onComplete) {
          scheduleUIUpdate();
          setTimeout(() => {
            onComplete(metrics);
          }, 100);
        }
      }

      // Defer UI update to next frame
      scheduleUIUpdate();
    },
    [currentIndex, targetText, isPaused, scheduleUIUpdate, onComplete, metrics]
  );

  // Timer for elapsed time updates
  useEffect(() => {
    if (metrics.isActive && !isPaused) {
      timerIdRef.current = window.setInterval(() => {
        scheduleUIUpdate();
      }, 100); // Update every 100ms
    }

    return () => {
      if (timerIdRef.current) {
        clearInterval(timerIdRef.current);
      }
    };
  }, [metrics.isActive, isPaused, scheduleUIUpdate]);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    setErrors([]);
    setMetrics({
      currentWPM: 0,
      currentAccuracy: 100,
      timeElapsed: 0,
      charactersTyped: 0,
      errorsCount: 0,
      isActive: false,
    });
    startTimeRef.current = null;
    keystrokesRef.current = [];

    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = undefined;
    }
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = undefined;
    }
  }, []);

  const pause = useCallback(() => {
    setIsPaused(true);
    setMetrics((prev) => ({ ...prev, isActive: false }));
  }, []);

  const resume = useCallback(() => {
    setIsPaused(false);
    setMetrics((prev) => ({ ...prev, isActive: true }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (timerIdRef.current) clearInterval(timerIdRef.current);
    };
  }, []);

  return {
    metrics,
    currentIndex,
    errors,
    handleKeyDown,
    reset,
    pause,
    resume,
    isPaused,
  };
};
