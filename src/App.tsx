import { useEffect, useState } from 'react';
import { TypingArea } from './components/TypingArea';
import { PerformanceHUD } from './components/PerformanceHUD';
import { useTypingEngine } from './hooks/useTypingEngine';

// Sample text for MVP (will be replaced with adaptive algorithm later)
const SAMPLE_TEXT = 'the quick brown fox jumps over the lazy dog and then runs fast';

function App() {
  const [isReady, setIsReady] = useState(false);
  const { metrics, currentIndex, errors, handleKeyDown, reset } = useTypingEngine({
    targetText: SAMPLE_TEXT,
    onComplete: (finalMetrics) => {
      console.log('Session complete:', finalMetrics);
    },
  });

  // Convert errors array to Set of indices for O(1) lookup
  const errorIndices = new Set(errors.map((_, idx) => idx));

  // Attach global keyboard listener
  useEffect(() => {
    if (!isReady) return;

    const handleKey = (e: KeyboardEvent) => {
      handleKeyDown(e);
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isReady, handleKeyDown]);

  const handleStart = () => {
    setIsReady(true);
    reset();
  };

  const handleReset = () => {
    reset();
    setIsReady(false);
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-neutral-800 py-6">
        <div className="max-w-5xl mx-auto px-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#E6E6FA' }}>
              TypingLab
            </h1>
            <p className="text-sm text-neutral-500 mt-1">Privacy-focused offline typing trainer</p>
          </div>

          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 transition-colors text-sm font-semibold"
          >
            Reset
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 py-12">
        <div className="max-w-5xl w-full space-y-8">
          {!isReady ? (
            /* Start Screen */
            <div className="text-center space-y-6">
              <div className="space-y-2">
                <h2 className="text-4xl font-bold" style={{ color: '#E6E6FA' }}>
                  Ready to improve your typing?
                </h2>
                <p className="text-lg text-neutral-400">
                  Click below or press any key to start
                </p>
              </div>

              <button
                onClick={handleStart}
                className="px-8 py-4 rounded-lg font-bold text-lg transition-all hover:scale-105"
                style={{
                  backgroundColor: '#E6E6FA',
                  color: '#171717',
                }}
              >
                Start Typing
              </button>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left mt-12">
                <div className="bg-neutral-800 rounded-lg p-4">
                  <h3 className="font-bold mb-2" style={{ color: '#C8A2C8' }}>
                    ⚡ Performance
                  </h3>
                  <p className="text-sm text-neutral-400">
                    &lt;16ms input latency with vsync-aligned rendering
                  </p>
                </div>

                <div className="bg-neutral-800 rounded-lg p-4">
                  <h3 className="font-bold mb-2" style={{ color: '#C8A2C8' }}>
                    🔒 Privacy-First
                  </h3>
                  <p className="text-sm text-neutral-400">
                    All data stored locally in IndexedDB, zero telemetry
                  </p>
                </div>

                <div className="bg-neutral-800 rounded-lg p-4">
                  <h3 className="font-bold mb-2" style={{ color: '#C8A2C8' }}>
                    📱 Cross-Platform
                  </h3>
                  <p className="text-sm text-neutral-400">
                    PWA installable on Windows, Mac, and Android
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Typing Interface */
            <div className="space-y-6">
              {/* Performance HUD */}
              <div className="flex justify-center">
                <PerformanceHUD metrics={metrics} />
              </div>

              {/* Typing Area */}
              <TypingArea
                targetText={SAMPLE_TEXT}
                currentIndex={currentIndex}
                errors={errorIndices}
              />

              {/* Instructions */}
              <div className="text-center">
                <p className="text-sm text-neutral-500">
                  Type the text above. Press <kbd className="px-2 py-1 bg-neutral-800 rounded text-xs">Backspace</kbd> to correct errors.
                </p>
              </div>

              {/* Completion Message */}
              {currentIndex >= SAMPLE_TEXT.length && (
                <div className="text-center space-y-4 animate-pulse-slow">
                  <p className="text-2xl font-bold" style={{ color: '#E6E6FA' }}>
                    Complete! 🎉
                  </p>
                  <button
                    onClick={handleReset}
                    className="px-6 py-3 rounded-lg font-semibold transition-colors"
                    style={{
                      backgroundColor: '#E6E6FA',
                      color: '#171717',
                    }}
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 py-4">
        <div className="max-w-5xl mx-auto px-8 text-center text-xs text-neutral-600">
          <p>
            Vite {import.meta.env.MODE} | React 19 | TypeScript 5.7 | Build: MVP Phase
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
