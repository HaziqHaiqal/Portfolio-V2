'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '@components/Provider/ThemeProvider';
import type { OccasionId } from '@constants/occasions';
import { createScene } from '@lib/occasionScene';
import { cn } from '@lib/utils';

export default function OccasionCanvas({
  occasion,
  preview = false,
}: {
  occasion: OccasionId;
  /** Fills its parent instead of the top of the page. */
  preview?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isDarkMode } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let measuredAt = 0;
    const scene = createScene(occasion, isDarkMode);

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      measuredAt = 0;
    };

    // Two bars exist (desktop and phone) and only one of them is on screen.
    const measureBar = () => {
      const bars = canvas.parentElement?.querySelectorAll('[data-nav-bar]');
      const origin = canvas.getBoundingClientRect();
      for (const bar of bars ?? []) {
        const box = bar.getBoundingClientRect();
        if (box.width) {
          const radius = parseFloat(getComputedStyle(bar).borderTopLeftRadius);
          return {
            left: box.left - origin.left,
            right: box.right - origin.left,
            top: box.top - origin.top,
            radius: Math.min(radius || 0, box.height / 2),
          };
        }
      }
      return null;
    };

    const tick = (now: number) => {
      // The first frame can be stamped slightly before the start.
      const delta = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      if (now - measuredAt > 400) {
        measuredAt = now;
        scene.setStage(width, height, measureBar());
      }
      ctx.clearRect(0, 0, width, height);
      scene.step(ctx, delta);
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      const run = !document.hidden;
      if (run && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    resize();
    canvas.style.opacity = '1';
    sync();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [occasion, isDarkMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-occasion={occasion}
      className={cn(
        'pointer-events-none inset-x-0 top-0 w-full opacity-0 transition-opacity duration-500 [mask-image:linear-gradient(#000_45%,transparent)]',
        preview ? 'absolute h-full' : 'fixed z-40 h-48 md:h-56'
      )}
    />
  );
}
