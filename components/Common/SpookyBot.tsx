'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { preload } from 'react-dom';

export type SpookyMood =
  | 'happy'
  | 'thinking'
  | 'typing'
  | 'laughing'
  | 'excited'
  | 'shy'
  | 'whistling'
  | 'sad'
  | 'sleepy'
  | 'surprised'
  | 'wink';

const MOODS: SpookyMood[] = [
  'shy',
  'sad',
  'sleepy',
  'surprised',
  'wink',
  'excited',
  'whistling',
];
const INK = '#232838';
const ACCENT = '#6B8EC4';
const TEAR = '#8fd3fe';
const BLUSH = '#f07c98';
const BODY = '/spooky/plush-body-4.webp';
const ARM_LEFT = '/spooky/plush-arm-left.webp';
const ARM_RIGHT = '/spooky/plush-arm-right.webp';
const line = {
  stroke: INK,
  strokeWidth: 1.3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;

// The face is drawn in the old 44-unit layout, then moved onto the plush's eyes.
const Left = ({ children }: { children: ReactNode }) => (
  <g transform="translate(19.2 28.3) scale(1.2) translate(-18 -23)">
    {children}
  </g>
);
const Right = ({ children }: { children: ReactNode }) => (
  <g transform="translate(28.8 28.3) scale(1.2) translate(-30 -23)">
    {children}
  </g>
);
const Mouth = ({ children }: { children: ReactNode }) => (
  <g transform="translate(0 5.2)">{children}</g>
);

const eye = (cx: number, cy = 23, rx = 1.8, ry = 2.6) => (
  <g className="spooky-eye">
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} />
    <ellipse
      cx={cx - rx * 0.32}
      cy={cy - ry * 0.42}
      rx={rx * 0.3}
      ry={ry * 0.26}
      fill="#fff"
      opacity="0.85"
    />
    <ellipse
      cx={cx + rx * 0.3}
      cy={cy + ry * 0.38}
      rx={rx * 0.13}
      ry={ry * 0.1}
      fill="#fff"
      opacity="0.7"
    />
  </g>
);

// A big eye with tears welling up along the bottom.
const teary = (cx: number, cy = 23.2) => (
  <g className="spooky-eye">
    <ellipse cx={cx} cy={cy} rx="2.35" ry="2.9" fill={INK} />
    <path
      d={`M${cx - 2.2} ${cy + 0.7}q2.2 1.1 4.4 0q-.35 2.25-2.2 2.25t-2.2-2.25z`}
      fill={TEAR}
      opacity="0.85"
    />
    <ellipse cx={cx - 0.75} cy={cy - 1.05} rx="1" ry="0.95" fill="#fff" />
    <circle cx={cx + 0.9} cy={cy + 1.5} r="0.45" fill="#fff" />
  </g>
);

const blush = (x: number) =>
  [0, 1.1, 2.2].map((step) => (
    <path
      key={step}
      d={`M${x + step} 31.3l.7-1.4`}
      {...line}
      stroke={BLUSH}
      strokeWidth={0.5}
    />
  ));

function Face({ mood }: { mood: SpookyMood }) {
  switch (mood) {
    case 'laughing':
      return (
        <>
          <Left>
            <path d="M16.4 21.4l2.6 1.6-2.6 1.6" {...line} strokeWidth={1.5} />
          </Left>
          <Right>
            <path d="M31.6 21.4l-2.6 1.6 2.6 1.6" {...line} strokeWidth={1.5} />
          </Right>
          <Mouth>
            <path d="M21.8 27h4.4q0 3-2.2 3t-2.2-3z" fill={INK} />
          </Mouth>
        </>
      );
    case 'thinking':
      return (
        <>
          <Left>{eye(18.6, 21.8, 1.7, 2.4)}</Left>
          <Right>{eye(30.6, 21.8, 1.7, 2.4)}</Right>
          {[38.6, 41.2, 43.8].map((cx, index) => (
            <circle
              key={cx}
              className="spooky-dot"
              cx={cx}
              cy="9.4"
              r="1.1"
              fill={ACCENT}
              style={{ animationDelay: `${index * 0.2}s` }}
            />
          ))}
        </>
      );
    case 'typing':
      return (
        <>
          <Left>{eye(18, 24.6, 1.8, 2.2)}</Left>
          <Right>{eye(30, 24.6, 1.8, 2.2)}</Right>
        </>
      );
    case 'excited':
      return (
        <>
          <Left>
            <path d="M16 24l2-2.4 2 2.4" {...line} strokeWidth={1.5} />
          </Left>
          <Right>
            <path d="M28 24l2-2.4 2 2.4" {...line} strokeWidth={1.5} />
          </Right>
          <Mouth>
            <path d="M22.2 27h3.6q0 2.6-1.8 2.6t-1.8-2.6z" fill={INK} />
          </Mouth>
        </>
      );
    case 'shy':
      return (
        <>
          <Left>
            <path d="M16.3 23.8q1.7-2.1 3.4 0" {...line} strokeWidth={1.5} />
          </Left>
          <Right>
            <path d="M28.3 23.8q1.7-2.1 3.4 0" {...line} strokeWidth={1.5} />
          </Right>
          {blush(14.3)}
          {blush(30.6)}
          <Mouth>
            <path
              d="M22.2 27.6q.45.5.9 0t.9 0t.9 0t.9 0"
              {...line}
              strokeWidth={1}
            />
          </Mouth>
        </>
      );
    case 'whistling':
      return (
        <>
          <Left>{eye(18.9, 22.3, 1.7, 2.3)}</Left>
          <Right>{eye(30.9, 22.3, 1.7, 2.3)}</Right>
          <Mouth>
            <circle cx="25.4" cy="28.4" r="0.8" {...line} strokeWidth={1} />
          </Mouth>
          <text x="35.6" y="16.4" fontSize="6" fontWeight="700" fill={ACCENT}>
            ♪
          </text>
        </>
      );
    case 'sad':
      return (
        <>
          <Left>{teary(18)}</Left>
          <Right>{teary(30)}</Right>
          <Mouth>
            <path
              d="M22 28.7q.6-.6 1.2 0t1.2 0t1.2 0"
              {...line}
              strokeWidth={1}
            />
          </Mouth>
        </>
      );
    case 'sleepy':
      return (
        <>
          <Left>
            <path d="M16.2 23.4q1.8 1.3 3.6 0" {...line} />
          </Left>
          <Right>
            <path d="M28.2 23.4q1.8 1.3 3.6 0" {...line} />
          </Right>
          <text x="37.6" y="13.6" fontSize="4.5" fontWeight="700" fill={ACCENT}>
            z
          </text>
          <text x="40.2" y="10.6" fontSize="6" fontWeight="700" fill={ACCENT}>
            z
          </text>
        </>
      );
    case 'surprised':
      return (
        <>
          <Left>{eye(18, 22.6, 2.2, 2.9)}</Left>
          <Right>{eye(30, 22.6, 2.2, 2.9)}</Right>
          <Mouth>
            <ellipse cx="24" cy="28.8" rx="1.2" ry="1.5" fill={INK} />
          </Mouth>
        </>
      );
    case 'wink':
      return (
        <>
          <Left>{eye(18)}</Left>
          <Right>
            <path d="M28.2 23.6q1.8-2 3.6 0" {...line} strokeWidth={1.5} />
          </Right>
          <Mouth>
            <path d="M22.4 27.4q1.6 1.4 3.2 0" {...line} />
          </Mouth>
        </>
      );
    default:
      return (
        <>
          <Left>{eye(18)}</Left>
          <Right>{eye(30)}</Right>
        </>
      );
  }
}

export default function SpookyBot({
  className = '',
  excited = false,
  mood: forced,
  moods = MOODS,
  ground = true,
}: {
  className?: string;
  excited?: boolean;
  mood?: SpookyMood;
  /** The moods Spooky picks from when idle. */
  moods?: SpookyMood[];
  /** The soft shadow under him, which looks odd when he peeks in sideways. */
  ground?: boolean;
}) {
  for (const src of [BODY, ARM_LEFT, ARM_RIGHT]) preload(src, { as: 'image' });
  const [idle, setIdle] = useState<SpookyMood>('happy');
  const lookRef = useRef<SVGGElement>(null);
  const id = `spooky${useId().replace(/[^\w-]/g, '')}`;

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const later = (ms: number, run: () => void) => {
      timer = window.setTimeout(run, ms);
    };
    // Every face shows once, in a shuffled order, before any repeats, and never twice in a row.
    let bag: SpookyMood[] = [];
    let last: SpookyMood | null = null;
    const next = () => {
      if (!bag.length) {
        bag = [...moods];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        if (bag.length > 1 && bag[bag.length - 1] === last)
          [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      last = bag.pop() ?? 'happy';
      return last;
    };
    const rest = () =>
      later(3500 + Math.random() * 4000, () => {
        setIdle(next());
        later(2200, () => {
          setIdle('happy');
          rest();
        });
      });
    rest();
    return () => clearTimeout(timer);
  }, [moods]);

  useEffect(() => {
    if (
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !matchMedia('(pointer: fine)').matches
    )
      return;
    let frame = 0;
    const follow = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const look = lookRef.current;
        const box = look?.ownerSVGElement?.getBoundingClientRect();
        if (!look || !box) return;
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(distance / 160, 1) * 1.4;
        look.style.transform = `translate(${(dx / distance) * reach}px, ${(dy / distance) * reach}px)`;
      });
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
    };
  }, []);

  const mood = excited ? 'excited' : (forced ?? idle);

  return (
    <svg
      viewBox="2 5 44 44"
      aria-hidden="true"
      data-mood={mood}
      className={mood === 'excited' ? `${className} spooky-waving` : className}
    >
      <defs>
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" stopColor="#3C5A8A" stopOpacity="0.35" />
          <stop offset="1" stopColor="#3C5A8A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {ground && (
        <ellipse
          cx="24"
          cy="44.4"
          rx="12.5"
          ry="2"
          fill={`url(#${id}-ground)`}
        />
      )}
      <image
        href={ARM_LEFT}
        x="3.95"
        y="27.38"
        width="8.6"
        height="10.67"
        preserveAspectRatio="none"
      />
      <g className="spooky-arm">
        <image
          href={ARM_RIGHT}
          x="35.45"
          y="27.38"
          width="8.63"
          height="10.67"
          preserveAspectRatio="none"
        />
      </g>
      <image href={BODY} x="2" y="5" width="44" height="44" />

      <g ref={lookRef} className="spooky-look">
        <g key={mood} className="spooky-face">
          <Face mood={mood} />
        </g>
      </g>
    </svg>
  );
}
