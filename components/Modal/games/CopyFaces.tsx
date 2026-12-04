'use client';

import { useEffect, useRef, useState } from 'react';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';
import {
  ACCENT,
  GameHud,
  GameResult,
  INTRO_MS,
  scoreRound,
  type GameProps,
  type Result,
} from './shared';

const BEST_KEY = 'spooky-faces-best';
const FACES: { mood: SpookyMood; label: string }[] = [
  { mood: 'wink', label: 'wink' },
  { mood: 'surprised', label: 'wow' },
  { mood: 'shy', label: 'shy' },
  { mood: 'laughing', label: 'haha' },
];

type Phase = 'intro' | 'watch' | 'copy' | 'nice' | 'over';

const SAY: Record<Phase, string> = {
  intro: 'Watch my faces, then copy them!',
  watch: 'Watch me',
  copy: 'Your turn',
  nice: 'Nice!',
  over: '',
};

export default function CopyFaces({ onAgain, onMenu, onExit }: GameProps) {
  const pressRef = useRef<(index: number) => void>(() => {});
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState(1);
  const [mood, setMood] = useState<SpookyMood>('wink');
  const [lit, setLit] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let timers: number[] = [];
    let litTimer = 0;
    let moodTimer = 0;
    let stage: Phase = 'intro';
    let sequence: number[] = [];
    let step = 0;
    let done = 0;

    const later = (ms: number, run: () => void) => {
      timers.push(window.setTimeout(run, ms));
    };
    const go = (next: Phase) => {
      stage = next;
      setPhase(next);
    };
    const light = (index: number, ms: number) => {
      window.clearTimeout(litTimer);
      setLit(index);
      litTimer = window.setTimeout(() => setLit(null), ms);
    };
    const nextFace = () => {
      let face = 0;
      do face = Math.floor(Math.random() * FACES.length);
      while (face === sequence[sequence.length - 1]);
      return face;
    };
    const show = () => {
      go('watch');
      setRound(sequence.length - 1);
      // Longer rounds play a little faster.
      const beat = Math.max(620, 900 - (sequence.length - 2) * 40);
      sequence.forEach((face, index) => {
        later(500 + index * beat, () => {
          setMood(FACES[face].mood);
          light(face, beat - 280);
        });
        later(500 + index * beat + beat - 260, () => setMood('happy'));
      });
      later(500 + sequence.length * beat, () => {
        step = 0;
        go('copy');
      });
    };

    pressRef.current = (index) => {
      if (stage === 'watch' || stage === 'nice' || stage === 'over') return;
      light(index, 200);
      window.clearTimeout(moodTimer);
      setMood(FACES[index].mood);
      moodTimer = window.setTimeout(() => setMood('happy'), 450);
      if (stage !== 'copy') return;
      if (index !== sequence[step]) {
        timers.forEach(clearTimeout);
        timers = [];
        window.clearTimeout(moodTimer);
        setMood('sad');
        setResult(scoreRound(BEST_KEY, done));
        go('over');
        return;
      }
      step += 1;
      if (step < sequence.length) return;
      done = sequence.length;
      go('nice');
      later(250, () => setMood('excited'));
      later(1100, () => {
        setMood('happy');
        sequence.push(nextFace());
        show();
      });
    };

    const onKey = (event: KeyboardEvent) => {
      const index = Number(event.key) - 1;
      if (stage === 'copy' && index >= 0 && index < FACES.length)
        pressRef.current(index);
    };
    window.addEventListener('keydown', onKey);

    later(INTRO_MS, () => {
      sequence = [];
      sequence.push(nextFace());
      sequence.push(nextFace());
      setMood('happy');
      show();
    });

    return () => {
      timers.forEach(clearTimeout);
      window.clearTimeout(litTimer);
      window.clearTimeout(moodTimer);
      window.removeEventListener('keydown', onKey);
      pressRef.current = () => {};
    };
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center px-3 pb-3 pt-10 sm:px-4 sm:pt-12">
      <GameHud
        left={
          <>
            round <span className={ACCENT}>{Math.max(1, round)}</span>
          </>
        }
        onExit={onExit}
      />

      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-2">
        <SpookyBot mood={mood} className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
        {phase === 'over' && result ? (
          <GameResult
            result={result}
            label={['face in a row', 'faces in a row']}
            onAgain={onAgain}
            onMenu={onMenu}
            className="mt-1"
          />
        ) : (
          <p className="text-gray-700 dark:text-gray-200">{SAY[phase]}</p>
        )}
      </div>

      {phase !== 'over' && (
        <div className="grid w-full max-w-md grid-cols-4 gap-2">
          {FACES.map((face, index) => (
            <button
              key={face.label}
              type="button"
              onClick={() => pressRef.current(index)}
              className={`flex flex-col items-center gap-0.5 rounded-xl border px-1 pb-1.5 pt-2 text-xs transition-colors ${
                lit === index
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-300'
                  : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-400 dark:hover:bg-gray-800'
              }`}
            >
              <SpookyBot mood={face.mood} className="h-9 w-9 sm:h-10 sm:w-10" />
              {face.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
