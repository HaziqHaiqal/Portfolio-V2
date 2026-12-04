'use client';

import type { ReactNode } from 'react';
import { m } from 'framer-motion';
import { X } from 'lucide-react';

export interface GameProps {
  onAgain: () => void;
  onMenu: () => void;
  onExit: () => void;
}

export interface Result {
  score: number;
  best: number;
  isNew: boolean;
}

export const ACCENT = 'text-emerald-600 dark:text-emerald-400';
export const INTRO_MS = 1600;

export const rand = (min: number, max: number) =>
  min + Math.random() * (max - min);
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
export const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const readBest = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};

/** Saves the score if it beats the best one in this browser. */
export const scoreRound = (key: string, score: number): Result => {
  const best = readBest(key);
  if (score > best) {
    try {
      localStorage.setItem(key, String(score));
    } catch {
      // A private window can refuse storage; the score still shows.
    }
  }
  return { score, best: Math.max(best, score), isNew: score > best };
};

export const wiggle = (element: HTMLElement | null) => {
  if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return;
  element.animate(
    [
      { transform: 'rotate(0)' },
      { transform: 'rotate(-12deg) scale(1.06)' },
      { transform: 'rotate(10deg)' },
      { transform: 'rotate(-8deg)' },
      { transform: 'rotate(5deg)' },
      { transform: 'rotate(0)' },
    ],
    { duration: 600, easing: 'ease-in-out' }
  );
};

export function GameHud({
  left,
  right,
  onExit,
}: {
  left: ReactNode;
  right?: ReactNode;
  onExit: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex items-center justify-between gap-3 text-gray-500 dark:text-gray-400 sm:inset-x-4 sm:top-3">
      <span>{left}</span>
      <span className="flex items-center gap-3">
        {right}
        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 font-sans text-xs text-gray-500 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
        >
          <X size={12} />
          Exit
        </button>
      </span>
    </div>
  );
}

export function GameIntro({ children }: { children: ReactNode }) {
  return (
    <m.p
      className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-6 pb-8 text-center text-gray-700 dark:text-gray-200"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {children}
    </m.p>
  );
}

export function GameResult({
  result,
  label,
  onAgain,
  onMenu,
  className = 'absolute inset-0 z-20 justify-center px-6 pb-12',
}: {
  result: Result;
  /** What the score counts, as [one, many]. */
  label: [string, string];
  onAgain: () => void;
  onMenu: () => void;
  className?: string;
}) {
  return (
    <m.div
      className={`flex flex-col items-center gap-1 text-center ${className}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <span className="font-sans text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
        {result.score}
      </span>
      <span className="text-gray-500 dark:text-gray-400">
        {result.score === 1 ? label[0] : label[1]} ·{' '}
        {result.isNew ? 'new best!' : `best ${result.best}`}
      </span>
      <span className="mt-3 flex flex-wrap justify-center gap-2 font-sans">
        <button
          type="button"
          onClick={onAgain}
          className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-gray-900 dark:hover:bg-emerald-300"
        >
          Play again
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-700/40 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Other games
        </button>
      </span>
    </m.div>
  );
}

export function Bug({
  color,
  className = '',
}: {
  color: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 26 26"
      aria-hidden="true"
      className={`text-gray-400 dark:text-gray-300 ${className}`}
    >
      <path
        d="M6 12 2.6 10M6 15.5H2.4M7 19.5l-3 2.4M20 12l3.4-2M20 15.5h3.6M19 19.5l3 2.4M11.2 5.4 9.4 2.4M14.8 5.4l1.8-3"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="13" cy="8.2" r="4" fill="#2b2f3a" />
      <circle cx="11.5" cy="7.6" r="1" fill="#fff" />
      <circle cx="14.5" cy="7.6" r="1" fill="#fff" />
      <ellipse cx="13" cy="15.8" rx="7.6" ry="8" fill={color} />
      <path d="M13 8.6v15" stroke="#2b2f3a" strokeWidth="1.1" opacity="0.55" />
      <g fill="#2b2f3a" opacity="0.7">
        <circle cx="9.8" cy="13.8" r="1.4" />
        <circle cx="16.3" cy="17.8" r="1.4" />
        <circle cx="10.4" cy="19.4" r="1.1" />
        <circle cx="16" cy="12.8" r="1" />
      </g>
      <ellipse
        cx="10.3"
        cy="11.6"
        rx="1.9"
        ry="1.1"
        fill="#fff"
        opacity="0.35"
      />
    </svg>
  );
}
