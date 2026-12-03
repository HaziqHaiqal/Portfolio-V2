'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BookOpen,
  Footprints,
  Gamepad2,
  Heart,
  Laptop,
  Piano,
  Plane,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import SectionHeader from '@components/Common/SectionHeader';
import type { Interest } from '@lib/supabase';
import { cn } from '@lib/utils';

const LOOKS: Record<string, { icon: LucideIcon; color: string }> = {
  coding: { icon: Laptop, color: 'bg-blue-700' },
  piano: { icon: Piano, color: 'bg-rose-700' },
  'playing instrument': { icon: Piano, color: 'bg-rose-700' },
  gaming: { icon: Gamepad2, color: 'bg-violet-700' },
  reading: { icon: BookOpen, color: 'bg-orange-700' },
  travelling: { icon: Plane, color: 'bg-cyan-700' },
  marathon: { icon: Footprints, color: 'bg-green-700' },
};
const SPARE = ['bg-blue-700', 'bg-rose-700', 'bg-violet-700', 'bg-green-700'];
const TILTS = [-6, 5, -3, 7, -5, 3];
// Where each sticker lands on the board: centre in % (px = phones, where they are bigger), size in % of the board width.
const SPOTS = [
  { x: 24, px: 20, y: 34, s: 24 },
  { x: 50, px: 51, y: 26, s: 19 },
  { x: 76, px: 83, y: 36, s: 21 },
  { x: 20, px: 15, y: 74, s: 18 },
  { x: 47, px: 48, y: 69, s: 22 },
  { x: 76, px: 83, y: 75, s: 19 },
];

const lookOf = (interest: Interest, index: number) =>
  LOOKS[interest.name.toLowerCase()] ?? {
    icon: Sparkles,
    color: SPARE[index % SPARE.length],
  };

interface InterestsSectionProps {
  interests: Interest[] | null | undefined;
}

export default function InterestsSection({ interests }: InterestsSectionProps) {
  const boardRef = useRef<HTMLUListElement>(null);
  const [go, setGo] = useState(false);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const start = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        start.disconnect();
        setGo(true);
      },
      { threshold: 0.4 }
    );
    start.observe(board);
    // Tapping a sticker slaps it down again.
    const again = (event: MouseEvent) => {
      const slap = (event.target as Element).closest<HTMLElement>(
        '.interest-slap'
      );
      if (!slap) return;
      slap.style.animation = 'none';
      void slap.offsetWidth;
      slap.style.animation = '';
      slap.style.animationDelay = '0s';
    };
    board.addEventListener('click', again);
    return () => {
      start.disconnect();
      board.removeEventListener('click', again);
    };
  }, [interests]);

  if (!interests || interests.length === 0) return null;

  return (
    <section id="interests" className="relative overflow-hidden px-6 py-32">
      <div className="relative z-10 mx-auto max-w-7xl">
        <SectionHeader
          icon={Heart}
          title="Interests"
          accentClass="text-purple-500"
          gradientClass="from-purple-600 to-purple-400"
        />

        <ul
          ref={boardRef}
          className={cn(
            'relative mx-auto aspect-[1/1.05] w-full max-w-[680px] [container-type:inline-size] sm:aspect-[16/10]',
            go && 'interest-go'
          )}
        >
          {interests.map((interest, index) => {
            const { icon: Icon, color } = lookOf(interest, index);
            const spot = SPOTS[index % SPOTS.length];
            return (
              <li
                key={interest.id}
                className="interest-spot absolute -translate-x-1/2 -translate-y-1/2 hover:z-10"
                style={
                  {
                    '--x': `${spot.x}%`,
                    '--px': `${spot.px}%`,
                    top: `${spot.y}%`,
                    '--s': spot.s,
                    '--r': `${TILTS[index % TILTS.length]}deg`,
                    '--delay': `${index * 0.13}s`,
                    '--t': `${(2.4 + index * 0.35).toFixed(2)}s`,
                  } as CSSProperties
                }
              >
                <div className="interest-slap">
                  <div className="interest-bob">
                    <div
                      className={cn(
                        'interest-disc flex aspect-square cursor-pointer select-none flex-col items-center justify-center gap-[7%] rounded-full border-solid border-white font-extrabold leading-none text-white shadow-[0_12px_22px_-8px_rgba(0,0,0,.55)]',
                        color
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={2.25}
                        className="h-[30%] w-[30%]"
                      />
                      <span className="whitespace-nowrap">{interest.name}</span>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
