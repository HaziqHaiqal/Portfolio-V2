'use client';

import { useEffect, useState } from 'react';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';
import TerminalBar from './TerminalBar';

const STEPS: { mood: SpookyMood; text: string; ms: number }[] = [
  { mood: 'sleepy', text: 'Waking Spooky up…', ms: 1400 },
  { mood: 'surprised', text: 'Oh, a visitor!', ms: 1300 },
  { mood: 'excited', text: 'Coming!', ms: 2200 },
  { mood: 'thinking', text: 'Almost there…', ms: 0 },
];

export default function SpookyLoading() {
  const [step, setStep] = useState(0);
  const { mood, text, ms } = STEPS[step];

  useEffect(() => {
    if (!ms) return;
    const timer = window.setTimeout(() => setStep((n) => n + 1), ms);
    return () => clearTimeout(timer);
  }, [ms]);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-gray-800">
      <TerminalBar />
      <div className="spooky-loading flex flex-1 flex-col items-center justify-center gap-4 pb-12">
        <span className="spooky-bob" aria-hidden="true">
          <SpookyBot
            mood={mood}
            className="block h-24 w-24 drop-shadow-[0_8px_10px_rgba(15,23,42,0.22)] sm:h-28 sm:w-28"
          />
        </span>
        <p
          role="status"
          className="text-base font-semibold text-gray-700 dark:text-gray-200"
        >
          {text}
        </p>
      </div>
    </div>
  );
}
