'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';
import {
  ACCENT,
  Bug,
  GameHud,
  GameIntro,
  GameResult,
  INTRO_MS,
  clamp,
  rand,
  scoreRound,
  type GameProps,
  type Result,
} from './shared';

const BEST_KEY = 'spooky-catch-best';
const LIVES = 3;
const BUG = 30;
const COLOURS = ['#f87171', '#fbbf24', '#a78bfa', '#fb923c'];

interface Falling {
  x: number;
  y: number;
  speed: number;
  sway: number;
}

export default function CatchBugs({ onAgain, onMenu, onExit }: GameProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);
  const bugRefs = useRef(new Map<number, HTMLDivElement>());
  const [phase, setPhase] = useState<'intro' | 'playing' | 'over'>('intro');
  const [bugs, setBugs] = useState<{ id: number; color: string }[]>([]);
  const [caught, setCaught] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [mood, setMood] = useState<SpookyMood>('excited');
  const [plusOne, setPlusOne] = useState<{ id: number; x: number } | null>(
    null
  );
  const [result, setResult] = useState<Result | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const bot = botRef.current;
    if (!box || !bot) return;
    const falling = new Map<number, Falling>();
    const keys = { left: false, right: false };
    let W = 0;
    let H = 0;
    let S = 64;
    let x = 0;
    let target = 0;
    let playing = false;
    let frame = 0;
    let last = 0;
    let spawnAt = 0;
    let count = 0;
    let missed = 0;
    let nextId = 0;
    let moodTimer = 0;
    let startTimer = 0;

    const measure = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      S = Math.round(clamp(Math.min(W, H) * 0.2, 52, 72));
      bot.style.width = `${S}px`;
      bot.style.height = `${S}px`;
      x = clamp(x || W / 2, S / 2, W - S / 2);
      target = clamp(target || x, S / 2, W - S / 2);
    };
    const placeBot = () => {
      bot.style.transform = `translate(${x - S / 2}px, ${H - S - 4}px)`;
    };
    const flash = (face: SpookyMood, ms: number) => {
      window.clearTimeout(moodTimer);
      setMood(face);
      moodTimer = window.setTimeout(() => setMood('happy'), ms);
    };
    const spawn = () => {
      nextId += 1;
      const id = nextId;
      falling.set(id, {
        x: rand(BUG / 2 + 4, W - BUG / 2 - 4),
        y: -BUG / 2,
        // Bugs fall faster with every catch, measured in screen heights per second.
        speed: H * Math.min(0.9, 0.3 + count * 0.017) * rand(0.9, 1.15),
        sway: rand(0, 6),
      });
      setBugs((list) => [...list, { id, color: COLOURS[id % COLOURS.length] }]);
    };
    const remove = (id: number) => {
      falling.delete(id);
      setBugs((list) => list.filter((bug) => bug.id !== id));
    };
    const finish = () => {
      playing = false;
      cancelAnimationFrame(frame);
      falling.clear();
      setBugs([]);
      window.clearTimeout(moodTimer);
      setMood('sad');
      setResult(scoreRound(BEST_KEY, count));
      setPhase('over');
    };

    const tick = (now: number) => {
      if (!playing) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const keySpeed = Math.max(480, W * 0.8);
      if (keys.left) target -= keySpeed * dt;
      if (keys.right) target += keySpeed * dt;
      target = clamp(target, S / 2, W - S / 2);
      x += (target - x) * Math.min(1, dt * 16);
      placeBot();

      if (now >= spawnAt) {
        spawn();
        spawnAt = now + Math.max(420, 1050 - count * 28) * rand(0.8, 1.2);
      }

      const mouth = H - S * 0.75;
      for (const [id, bug] of falling) {
        bug.y += bug.speed * dt;
        const element = bugRefs.current.get(id);
        if (element)
          element.style.transform = `translate(${bug.x - BUG / 2}px, ${bug.y - BUG / 2}px) rotate(${Math.sin(now / 110 + bug.sway) * 9}deg)`;
        if (
          bug.y >= mouth - 8 &&
          bug.y <= mouth + S * 0.4 &&
          Math.abs(bug.x - x) < S * 0.5
        ) {
          remove(id);
          count += 1;
          setCaught(count);
          setPlusOne({ id: count, x });
          flash('excited', 380);
        } else if (bug.y > H + BUG) {
          remove(id);
          missed += 1;
          setLives(LIVES - missed);
          flash('sad', 700);
          if (missed >= LIVES) return finish();
        }
      }
      frame = requestAnimationFrame(tick);
    };

    const aim = (event: PointerEvent) => {
      if (playing) target = event.clientX - box.getBoundingClientRect().left;
    };
    const steer = (down: boolean) => (event: KeyboardEvent) => {
      if (!playing) return;
      if (event.key === 'ArrowLeft') keys.left = down;
      else if (event.key === 'ArrowRight') keys.right = down;
      else return;
      event.preventDefault();
    };
    const press = steer(true);
    const release = steer(false);
    box.addEventListener('pointermove', aim);
    box.addEventListener('pointerdown', aim);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    const resize = new ResizeObserver(() => {
      measure();
      placeBot();
    });
    resize.observe(box);

    measure();
    placeBot();
    startTimer = window.setTimeout(() => {
      playing = true;
      setPhase('playing');
      setMood('happy');
      last = performance.now();
      spawnAt = last + 300;
      frame = requestAnimationFrame(tick);
    }, INTRO_MS);

    return () => {
      playing = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(startTimer);
      window.clearTimeout(moodTimer);
      box.removeEventListener('pointermove', aim);
      box.removeEventListener('pointerdown', aim);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      resize.disconnect();
    };
  }, []);

  return (
    <div
      ref={boxRef}
      className={`absolute inset-0 ${phase === 'playing' ? 'touch-none' : ''}`}
    >
      <GameHud
        left={
          <>
            bugs <span className={ACCENT}>{caught}</span>
          </>
        }
        right={
          <span className="flex gap-1" aria-label={`${lives} lives left`}>
            {Array.from({ length: LIVES }, (_, index) => (
              <svg
                key={index}
                viewBox="0 0 12 11"
                aria-hidden="true"
                className={`h-3 w-3 ${index < lives ? 'fill-pink-400' : 'fill-gray-300 dark:fill-gray-700'}`}
              >
                <path d="M6 10.5S.5 7 .5 3.6A2.9 2.9 0 0 1 6 2.2a2.9 2.9 0 0 1 5.5 1.4C11.5 7 6 10.5 6 10.5z" />
              </svg>
            ))}
          </span>
        }
        onExit={onExit}
      />

      {bugs.map((bug) => (
        <div
          key={bug.id}
          ref={(element) => {
            if (element) bugRefs.current.set(bug.id, element);
            else bugRefs.current.delete(bug.id);
          }}
          className="pointer-events-none absolute left-0 top-0 z-10"
          style={{
            width: BUG,
            height: BUG,
            transform: `translate(-${BUG * 2}px, -${BUG * 2}px)`,
          }}
        >
          <Bug color={bug.color} className="h-full w-full" />
        </div>
      ))}

      <div ref={botRef} className="pointer-events-none absolute left-0 top-0">
        <SpookyBot mood={mood} className="block h-full w-full" />
      </div>

      {plusOne && (
        <m.span
          key={plusOne.id}
          className={`pointer-events-none absolute bottom-[88px] z-30 text-xs font-bold ${ACCENT}`}
          style={{ left: plusOne.x, x: '-50%' }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: [0, 1, 0], y: [4, -6, -16] }}
          transition={{ duration: 0.7 }}
        >
          +1
        </m.span>
      )}

      {phase === 'intro' && <GameIntro>Move me to catch the bugs!</GameIntro>}

      {phase === 'over' && result && (
        <GameResult
          result={result}
          label={['bug caught', 'bugs caught']}
          onAgain={onAgain}
          onMenu={onMenu}
        />
      )}
    </div>
  );
}
