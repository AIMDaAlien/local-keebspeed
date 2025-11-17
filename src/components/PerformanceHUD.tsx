import type { LiveMetrics } from '@/types';

interface PerformanceHUDProps {
  metrics: LiveMetrics;
  className?: string;
}

/**
 * Real-time performance display
 * Updates via rAF, max 60fps
 */
export const PerformanceHUD: React.FC<PerformanceHUDProps> = ({ metrics, className = '' }) => {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`flex gap-6 items-center ${className}`}>
      {/* WPM */}
      <div className="flex flex-col items-center">
        <span className="text-4xl font-bold font-mono" style={{ color: '#E6E6FA' }}>
          {metrics.currentWPM}
        </span>
        <span className="text-xs text-neutral-500 uppercase tracking-wider">WPM</span>
      </div>

      {/* Accuracy */}
      <div className="flex flex-col items-center">
        <span className="text-3xl font-bold font-mono text-neutral-300">
          {metrics.currentAccuracy}%
        </span>
        <span className="text-xs text-neutral-500 uppercase tracking-wider">Accuracy</span>
      </div>

      {/* Time */}
      <div className="flex flex-col items-center">
        <span className="text-2xl font-mono text-neutral-400">
          {formatTime(metrics.timeElapsed)}
        </span>
        <span className="text-xs text-neutral-500 uppercase tracking-wider">Time</span>
      </div>

      {/* Errors */}
      <div className="flex flex-col items-center">
        <span className="text-2xl font-mono text-red-400">{metrics.errorsCount}</span>
        <span className="text-xs text-neutral-500 uppercase tracking-wider">Errors</span>
      </div>
    </div>
  );
};
