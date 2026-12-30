'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@components/Provider/ThemeProvider';
import type { NewYear } from '@constants/occasions';
import { useMotionAllowed } from '@hooks/useCommon';
import { createDotBoard, DIGIT_ROWS } from '@lib/dotBoard';
import { cn } from '@lib/utils';

const STEP_MS = 50;
// Covers the line under the digits; the bar cuts off the rest.
const BELOW_DIGITS = 56;

/** Goes inside a header bar, which grows to hold it. */
export default function HeaderCountdown({
  year,
  target,
  open,
}: NewYear & { open: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const digitsRef = useRef<HTMLDivElement>(null);
  const { isDarkMode } = useTheme();
  const motionAllowed = useMotionAllowed();
  const [over, setOver] = useState(() => Date.now() >= target);

  useEffect(() => {
    const timer = setTimeout(
      () => setOver(true),
      Math.max(0, target - Date.now())
    );
    return () => clearTimeout(timer);
  }, [target]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const digits = digitsRef.current;
    if (!canvas || !digits || !open) return;

    let board: ReturnType<typeof createDotBoard> = null;
    let builtFor = '';

    const build = () => {
      const width = canvas.offsetWidth;
      const pitch = parseFloat(getComputedStyle(digits).height) / DIGIT_ROWS;
      const key = `${width} ${pitch}`;
      // Only one of the two bars (desktop and phone) is on screen.
      if (!width || !pitch || key === builtFor) return;
      builtFor = key;
      // Its full height from the start, so it isn't redrawn while the bar opens.
      const height = digits.offsetTop + pitch * DIGIT_ROWS + BELOW_DIGITS;
      canvas.style.height = `${height}px`;
      board = createDotBoard(canvas, {
        width,
        height,
        pitch,
        top: digits.offsetTop,
        target,
        year,
        dark: isDarkMode,
        fireworks: motionAllowed,
      });
      board?.step(0);
    };

    build();
    const observer = new ResizeObserver(build);
    observer.observe(canvas);
    observer.observe(digits);
    const timer = setInterval(() => {
      if (!document.hidden) board?.step(STEP_MS);
    }, STEP_MS);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [open, target, year, isDarkMode, motionAllowed]);

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none',
        '[--countdown-dot:min(7px,calc((100vw-34px)/62))] [@media(max-height:760px)]:[--countdown-dot:min(6px,calc((100vw-34px)/62))]',
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-0 top-0 -z-10 w-full transition-opacity duration-300',
            !open && 'opacity-0'
          )}
        />
        <div
          ref={digitsRef}
          role="img"
          aria-label={over ? String(year) : `Countdown to ${year}`}
          className="mt-3 h-[calc(var(--countdown-dot)*14)]"
        />
        <p className="pt-2.5 text-center text-sm font-medium leading-5 text-gray-500 dark:text-gray-400">
          {over ? 'Happy New Year' : `until ${year}`}
        </p>
      </div>
    </div>
  );
}
