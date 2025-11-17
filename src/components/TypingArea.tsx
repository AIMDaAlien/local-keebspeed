import { useRef, useEffect } from 'react';

interface TypingAreaProps {
  targetText: string;
  currentIndex: number;
  errors: Set<number>;
  className?: string;
}

/**
 * Typing display with minimal latency
 * Uses CSS transforms for smooth cursor movement
 */
export const TypingArea: React.FC<TypingAreaProps> = ({
  targetText,
  currentIndex,
  errors,
  className = '',
}) => {
  const cursorRef = useRef<HTMLSpanElement>(null);

  // Update cursor position via CSS transform (GPU-accelerated)
  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const rafId = requestAnimationFrame(() => {
      const charWidth = 14.4; // JetBrains Mono ch width at 18px
      cursor.style.transform = `translateX(${currentIndex * charWidth}px)`;
    });

    return () => cancelAnimationFrame(rafId);
  }, [currentIndex]);

  return (
    <div className={`relative ${className}`}>
      <div className="relative font-mono text-2xl leading-relaxed select-none p-8 bg-neutral-800 rounded-lg min-h-[200px]">
        {/* Text display */}
        <div className="relative">
          {targetText.split('').map((char, idx) => {
            const isTyped = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const isError = errors.has(idx);
            const isSpace = char === ' ';

            return (
              <span
                key={idx}
                className={`
                  relative inline-block transition-colors duration-75
                  ${isTyped ? 'text-neutral-400' : 'text-neutral-600'}
                  ${isCurrent ? 'text-primary' : ''}
                  ${isError ? 'text-red-500 bg-red-500/10' : ''}
                  ${isSpace ? 'mx-[0.5ch]' : ''}
                `}
                style={{
                  minWidth: isSpace ? '1ch' : undefined,
                }}
              >
                {isSpace ? '·' : char}
              </span>
            );
          })}

          {/* Cursor */}
          <span
            ref={cursorRef}
            className="absolute bottom-0 left-0 h-[2px] w-[1ch] bg-primary animated"
            style={{
              transition: 'transform 50ms ease-out',
              willChange: 'transform',
            }}
          />
        </div>
      </div>
    </div>
  );
};
