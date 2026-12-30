'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@components/Provider/ThemeProvider';
import type { NewYear } from '@constants/occasions';
import {
  COUNTDOWN_LEAVES_AT,
  useMotionAllowed,
  useScrolledPast,
} from '@hooks/useCommon';
import { createDotBoard, DIGIT_ROWS } from '@lib/dotBoard';
import { cn } from '@lib/utils';

const STEP_MS = 50;

/** The time left in dots, under the header, with fireworks across the page. */
export default function NewYearCountdown({ year, target }: NewYear) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const digitsRef = useRef<HTMLDivElement>(null);
  const { isDarkMode } = useTheme();
  const motionAllowed = useMotionAllowed();
  const gone = useScrolledPast(COUNTDOWN_LEAVES_AT);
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
    if (!canvas || !digits) return;

    let board: ReturnType<typeof createDotBoard> = null;
    let onScreen = true;

    const build = () => {
      board = createDotBoard(canvas, {
        width: canvas.offsetWidth,
        height: canvas.offsetHeight,
        pitch: parseFloat(getComputedStyle(digits).height) / DIGIT_ROWS,
        top: digits.offsetTop,
        target,
        year,
        dark: isDarkMode,
        fireworks: motionAllowed,
      });
      board?.step(0);
    };

    const resize = new ResizeObserver(build);
    resize.observe(canvas);
    const visible = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    visible.observe(canvas);
    const timer = setInterval(() => {
      if (onScreen && !document.hidden) board?.step(STEP_MS);
    }, STEP_MS);
    return () => {
      resize.disconnect();
      visible.disconnect();
      clearInterval(timer);
    };
  }, [target, year, isDarkMode, motionAllowed]);

  return (
    <div className="enter-fade pointer-events-none absolute inset-x-0 top-0">
      <div
        className={cn(
          'relative pb-4 pt-[112px] transition-opacity duration-200 md:pt-[128px]',
          '[--countdown-dot:min(7px,calc(100vw/70))] [@media(max-height:760px)]:[--countdown-dot:min(5.75px,calc(100vw/70))]',
          gone && 'opacity-0'
        )}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
        <div
          ref={digitsRef}
          role="img"
          aria-label={over ? String(year) : `Countdown to ${year}`}
          className="h-[calc(var(--countdown-dot)*14)]"
        />
        <p className="relative pt-2.5 text-center text-sm font-medium leading-5 text-gray-500 dark:text-gray-400">
          {over ? 'Happy New Year' : `until ${year}`}
        </p>
      </div>
    </div>
  );
}
