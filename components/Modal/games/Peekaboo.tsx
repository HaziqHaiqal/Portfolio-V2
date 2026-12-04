'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';
import {
  ACCENT,
  GameHud,
  GameIntro,
  GameResult,
  INTRO_MS,
  clamp,
  lerp,
  rand,
  scoreRound,
  wiggle,
  type GameProps,
  type Result,
} from './shared';

const ROUND = 25_000;
const BEST_KEY = 'spooky-peekaboo-best';
const GIGGLES = ['hehe', 'haha!', 'hihi'];
const PEEK_MOODS: SpookyMood[] = ['happy', 'wink', 'whistling', 'surprised'];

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

interface Giggle {
  id: number;
  text: string;
  x: number;
  y: number;
}

export default function Peekaboo({ onAgain, onMenu, onExit }: GameProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLButtonElement>(null);
  const wiggleRef = useRef<HTMLSpanElement>(null);
  const tickleRef = useRef<() => void>(() => {});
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
    // 0 at the start of the round, 1 as the clock runs out, rising fastest at the end.
    const rush = () => {
      if (!playing) return 0;
      return clamp(1 - (ends - performance.now()) / ROUND, 0, 1) ** 2;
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
      setSecondsLeft(0);
      setResult(scoreRound(BEST_KEY, tickles));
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
      wiggle(wiggleRef.current);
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
    later(INTRO_MS, () => {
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
  }, []);

  return (
    <div ref={boxRef} className="absolute inset-0">
      <GameHud
        left={
          <>
            tickles <span className={ACCENT}>{score}</span>
          </>
        }
        right={
          <span className={ACCENT}>
            0:{String(secondsLeft).padStart(2, '0')}
          </span>
        }
        onExit={onExit}
      />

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

      {phase === 'intro' && <GameIntro>Tap me when I peek out!</GameIntro>}

      {phase === 'over' && result && (
        <GameResult
          result={result}
          label={['tickle', 'tickles']}
          onAgain={onAgain}
          onMenu={onMenu}
        />
      )}
    </div>
  );
}
