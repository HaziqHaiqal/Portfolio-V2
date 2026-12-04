'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { X } from 'lucide-react';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';

const ROUND = 25_000;
const BEST_KEY = 'spooky-peekaboo-best';
const GIGGLES = ['hehe', 'haha!', 'hihi'];
const PEEK_MOODS: SpookyMood[] = ['happy', 'wink', 'whistling', 'surprised'];
const ACCENT = 'text-emerald-600 dark:text-emerald-400';

type Side = 'bottom' | 'left' | 'right' | 'top';

interface Spot {
  side: Side;
  /** Where along that edge, from 0 to 1. */
  along: number;
  x: number;
  y: number;
  /** Which way his head points: 0 up, 90 right, -90 left, 180 down. */
  turn: number;
}

interface Result {
  score: number;
  best: number;
  isNew: boolean;
}

interface Giggle {
  id: number;
  text: string;
  x: number;
  y: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

const saveBest = (score: number) => {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    return;
  }
};

export default function SpookyPeekaboo({
  className = '',
  onExit,
}: {
  className?: string;
  onExit: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLButtonElement>(null);
  const wiggleRef = useRef<HTMLSpanElement>(null);
  const tickleRef = useRef<() => void>(() => {});
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'over'>('intro');
  const [score, setScore] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND / 1000);
  const [mood, setMood] = useState<SpookyMood>('wink');
  const [giggle, setGiggle] = useState<Giggle | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const bot = botRef.current;
    if (!box || !bot) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timers: number[] = [];
    let moodTimer = 0;
    let W = 0;
    let H = 0;
    let S = 64;
    let spot: Spot | null = null;
    let shown = false;
    let playing = false;
    let ends = 0;
    let tickles = 0;
    let giggles = 0;
    let restMood: SpookyMood = 'wink';

    const later = (ms: number, run: () => void) => {
      timers.push(window.setTimeout(run, ms));
    };
    const stopTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const measure = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      S = Math.round(clamp(Math.min(W, H) * 0.24, 56, 80));
      bot.style.width = `${S}px`;
      bot.style.height = `${S}px`;
    };
    // About 70% of him comes out, so his face is always in view.
    const spotAt = (side: Side, along: number): Spot => {
      const out = S * 0.72;
      if (side === 'left')
        return { side, along, turn: 90, x: out - S, y: H * along - S / 2 };
      if (side === 'right')
        return { side, along, turn: -90, x: W - out, y: H * along - S / 2 };
      if (side === 'top')
        return { side, along, turn: 180, x: W * along - S / 2, y: out - S };
      return { side, along, turn: 0, x: W * along - S / 2, y: H - out };
    };
    // 0 at the start of the round, 1 as the clock runs out, rising fastest at the end.
    const rush = () => {
      if (!playing) return 0;
      return clamp(1 - (ends - performance.now()) / ROUND, 0, 1) ** 2;
    };
    const place = (target: Spot, hidden: boolean, glide: boolean) => {
      const angle = (target.turn * Math.PI) / 180;
      const away = hidden ? S : 0;
      bot.style.transition =
        glide && !still
          ? `transform ${Math.round(lerp(170, 110, rush()))}ms ease-out`
          : 'none';
      bot.style.transform = `translate(${target.x - Math.sin(angle) * away}px, ${target.y + Math.cos(angle) * away}px) rotate(${target.turn}deg)`;
    };
    const popOut = (target: Spot, face?: SpookyMood) => {
      spot = target;
      place(target, true, false);
      bot.getBoundingClientRect();
      if (face) setMood(face);
      place(target, false, true);
      shown = true;
    };
    const hide = () => {
      shown = false;
      if (spot) place(spot, true, true);
    };

    const peek = () => {
      if (!playing) return;
      const options: [Side, number][] = (
        [
          ['bottom', rand(0.12, 0.45)],
          ['bottom', rand(0.55, 0.88)],
          ['left', rand(0.3, 0.65)],
          ['right', rand(0.3, 0.65)],
          ['top', rand(0.35, 0.65)],
        ] as [Side, number][]
      ).filter(([side]) => side !== spot?.side);
      const [side, along] = options[Math.floor(Math.random() * options.length)];
      popOut(
        spotAt(side, along),
        PEEK_MOODS[Math.floor(Math.random() * PEEK_MOODS.length)]
      );
      later(lerp(1300, 450, rush()), () => {
        hide();
        const pace = rush();
        later(rand(lerp(280, 120, pace), lerp(700, 260, pace)), peek);
      });
    };

    const finish = () => {
      playing = false;
      stopTimers();
      const best = readBest();
      if (tickles > best) saveBest(tickles);
      setSecondsLeft(0);
      setResult({
        score: tickles,
        best: Math.max(best, tickles),
        isNew: tickles > best,
      });
      setPhase('over');
      restMood = tickles ? 'excited' : 'whistling';
      popOut(spotAt('bottom', 0.5), restMood);
    };

    const laugh = () => {
      if (!spot) return;
      const angle = (spot.turn * Math.PI) / 180;
      giggles += 1;
      setGiggle({
        id: giggles,
        text: GIGGLES[(giggles - 1) % GIGGLES.length],
        x: clamp(spot.x + S / 2 + Math.sin(angle) * S * 0.62, 28, W - 28),
        y: clamp(spot.y + S / 2 - Math.cos(angle) * S * 0.62, 36, H - 16),
      });
      setMood('laughing');
      if (still) return;
      wiggleRef.current?.animate(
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

    tickleRef.current = () => {
      if (!shown) return;
      if (!playing) {
        laugh();
        window.clearTimeout(moodTimer);
        moodTimer = window.setTimeout(() => setMood(restMood), 900);
        return;
      }
      shown = false;
      tickles += 1;
      setScore(tickles);
      stopTimers();
      laugh();
      later(lerp(300, 220, rush()), () => {
        hide();
        const pace = rush();
        later(rand(lerp(300, 140, pace), lerp(650, 300, pace)), peek);
      });
    };

    const clock = window.setInterval(() => {
      if (!playing) return;
      const left = Math.max(0, ends - performance.now());
      setSecondsLeft(Math.ceil(left / 1000));
      if (left <= 0) finish();
    }, 200);

    const resize = new ResizeObserver(() => {
      measure();
      if (!spot) return;
      spot = spotAt(spot.side, spot.along);
      place(spot, !shown, false);
    });
    resize.observe(box);

    measure();
    popOut(spotAt('bottom', 0.72));
    later(1600, () => {
      playing = true;
      ends = performance.now() + ROUND;
      setPhase('playing');
      hide();
      later(450, peek);
    });

    return () => {
      playing = false;
      stopTimers();
      window.clearTimeout(moodTimer);
      window.clearInterval(clock);
      resize.disconnect();
      tickleRef.current = () => {};
    };
  }, [round]);

  const playAgain = () => {
    setResult(null);
    setScore(0);
    setSecondsLeft(ROUND / 1000);
    setMood('wink');
    setPhase('intro');
    setRound((count) => count + 1);
  };

  return (
    <div
      ref={boxRef}
      className={`relative select-none overflow-hidden font-mono text-sm ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex items-center justify-between gap-3 text-gray-500 dark:text-gray-400 sm:inset-x-4 sm:top-3">
        <span>
          tickles <span className={ACCENT}>{score}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className={ACCENT}>
            0:{String(secondsLeft).padStart(2, '0')}
          </span>
          {phase !== 'over' && (
            <button
              type="button"
              onClick={onExit}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 font-sans text-xs text-gray-500 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
            >
              <X size={12} />
              Stop
            </button>
          )}
        </span>
      </div>

      <button
        ref={botRef}
        type="button"
        aria-label="Tickle Spooky"
        onPointerDown={(event) => {
          event.preventDefault();
          tickleRef.current();
        }}
        onClick={(event) => {
          if (event.detail === 0) tickleRef.current();
        }}
        className="absolute left-0 top-0 z-10 h-16 w-16 cursor-pointer touch-manipulation rounded-full focus-visible:outline-none"
      >
        <span ref={wiggleRef} className="block h-full w-full origin-bottom">
          <SpookyBot
            mood={mood}
            ground={false}
            className="block h-full w-full"
          />
        </span>
      </button>

      {giggle && (
        <m.span
          key={giggle.id}
          className={`pointer-events-none absolute z-30 whitespace-nowrap text-xs font-bold ${ACCENT}`}
          style={{ left: giggle.x, top: giggle.y - 8, x: '-50%' }}
          initial={{ opacity: 0, y: 4, scale: 0.8 }}
          animate={{ opacity: [0, 1, 0], y: [4, -4, -14], scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          {giggle.text}
        </m.span>
      )}

      {phase === 'intro' && (
        <m.p
          className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-6 pb-8 text-center text-gray-700 dark:text-gray-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          Tap me when I peek out!
        </m.p>
      )}

      {phase === 'over' && result && (
        <m.div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 px-6 pb-12 text-center"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <span className="font-sans text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            {result.score}
          </span>
          <span className="text-gray-500 dark:text-gray-400">
            {result.score === 1 ? 'tickle' : 'tickles'} ·{' '}
            {result.isNew ? 'new best!' : `best ${result.best}`}
          </span>
          <span className="mt-3 flex flex-wrap justify-center gap-2 font-sans">
            <button
              type="button"
              onClick={playAgain}
              className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-gray-900 dark:hover:bg-emerald-300"
            >
              Play again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-700/40 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              Back to chat
            </button>
          </span>
        </m.div>
      )}
    </div>
  );
}
