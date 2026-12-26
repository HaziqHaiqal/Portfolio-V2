import type { OccasionId } from '@constants/occasions';

interface Bar {
  left: number;
  right: number;
  top: number;
  radius: number;
}

interface Piece {
  from: Recipe;
  sprite: HTMLCanvasElement[];
  size: number;
  alpha: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  sway: number;
  phase: number;
  angle: number;
  spin: number;
  /** Turns the piece over as it falls, like paper or a petal. */
  flip: number;
  lands: boolean;
  /** Seconds left lying on the bar, once it has landed. */
  rest: number | null;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  color: string;
}

/** Turn goes from 0 to 1 over the frames of a moving sprite. */
type Draw = (ctx: CanvasRenderingContext2D, turn: number) => void;

interface Recipe {
  /** Pieces on screen for every 100px of width. */
  density: number;
  size: [number, number];
  fall: [number, number];
  sway: number;
  spin: number;
  tumble?: boolean;
  /** Keeps the piece upright, rocking this far to each side. */
  swing?: number;
  bounce?: boolean;
  lands: number;
  /** Keeps these apart from each other and clear of the screen edges. */
  spread?: boolean;
  sprites: Draw[];
  /** Sprite width in pixels, for drawings with small details. */
  detail?: number;
  /** Frames in one second of movement, for sprites that move. */
  frames?: number;
  twinkles?: string[];
}

const TAU = Math.PI * 2;
const SPRITE = 64;
const REST_FADE = 0.9;

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

// Every drawing works in a box from -1 to 1.
function paint(draw: Draw, { detail = SPRITE, frames = 1 }: Recipe) {
  return Array.from({ length: frames }, (_, frame) => {
    const canvas = document.createElement('canvas');
    canvas.width = detail;
    canvas.height = detail;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(detail / 2, detail / 2);
      ctx.scale(detail / 2, detail / 2);
      draw(ctx, frame / frames);
    }
    return canvas;
  });
}

const softFlake =
  (color: string): Draw =>
  (ctx) => {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.62);
    glow.addColorStop(0, color);
    glow.addColorStop(0.55, color);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
  };

const crystal =
  (color: string): Draw =>
  (ctx) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * TAU) / 6);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -0.88);
      ctx.moveTo(-0.24, -0.76);
      ctx.lineTo(0, -0.54);
      ctx.lineTo(0.24, -0.76);
      ctx.restore();
    }
    ctx.stroke();
  };

const paper =
  (color: string): Draw =>
  (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(-0.42, -0.75, 0.84, 1.5);
  };

const ketupat: Draw = (ctx) => {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4d8b31';
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  ctx.ellipse(0, -0.8, 0.1, 0.15, 0, 0, TAU);
  ctx.moveTo(-0.03, 0.5);
  ctx.quadraticCurveTo(-0.08, 0.75, -0.24, 0.93);
  ctx.moveTo(0.03, 0.5);
  ctx.quadraticCurveTo(0.08, 0.75, 0.24, 0.93);
  ctx.stroke();

  ctx.save();
  ctx.translate(0, -0.08);
  ctx.rotate(Math.PI / 4);
  const side = 0.86;
  const cell = side / 4;
  ctx.beginPath();
  ctx.roundRect(-side / 2, -side / 2, side, side, 0.08);
  ctx.clip();
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const over = (row + col) % 2 === 0;
      const x = -side / 2 + col * cell;
      const y = -side / 2 + row * cell;
      const shade = over
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      const [edge, middle] = over
        ? ['#7fb545', '#b9de72']
        : ['#4d8b31', '#79b24a'];
      shade.addColorStop(0, edge);
      shade.addColorStop(0.5, middle);
      shade.addColorStop(1, edge);
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, cell + 0.01, cell + 0.01);
    }
  }
  ctx.restore();
};

const lantern: Draw = (ctx, turn) => {
  const gold = '#fbbf24';
  ctx.lineCap = 'round';
  ctx.strokeStyle = gold;
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.moveTo(0, -0.98);
  ctx.lineTo(0, -0.72);
  for (const thread of [-0.09, 0, 0.09]) {
    ctx.moveTo(thread * 0.4, 0.44);
    ctx.quadraticCurveTo(
      thread,
      0.66,
      thread + Math.sin(turn * TAU) * 0.08,
      0.95
    );
  }
  ctx.stroke();

  const glow = ctx.createRadialGradient(0, -0.12, 0.05, 0, -0.14, 0.74);
  glow.addColorStop(0, '#ffb457');
  glow.addColorStop(0.45, '#ef3b2f');
  glow.addColorStop(1, '#b0101c');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, -0.14, 0.74, 0.54, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
  ctx.lineWidth = 0.035;
  for (const rib of [0.24, 0.52]) {
    ctx.beginPath();
    ctx.ellipse(0, -0.14, rib, 0.54, 0, 0, TAU);
    ctx.stroke();
  }

  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.roundRect(-0.27, -0.76, 0.54, 0.13, 0.04);
  ctx.roundRect(-0.24, 0.35, 0.48, 0.12, 0.04);
  ctx.fill();
};

const angPow: Draw = (ctx) => {
  const fill = ctx.createLinearGradient(-0.5, -0.8, 0.5, 0.8);
  fill.addColorStop(0, '#f0383c');
  fill.addColorStop(1, '#bf1220');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(-0.54, -0.84, 1.08, 1.68, 0.1);
  ctx.fill();
  ctx.fillStyle = '#9f0f1b';
  ctx.beginPath();
  ctx.moveTo(-0.54, -0.74);
  ctx.quadraticCurveTo(-0.54, -0.84, -0.44, -0.84);
  ctx.lineTo(0.44, -0.84);
  ctx.quadraticCurveTo(0.54, -0.84, 0.54, -0.74);
  ctx.quadraticCurveTo(0, -0.22, -0.54, -0.74);
  ctx.fill();
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.arc(0, 0.1, 0.27, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#c8141f';
  ctx.fillRect(-0.09, 0.01, 0.18, 0.18);
};

const coin: Draw = (ctx) => {
  const fill = ctx.createLinearGradient(-0.7, -0.7, 0.7, 0.7);
  fill.addColorStop(0, '#fde68a');
  fill.addColorStop(0.5, '#fbbf24');
  fill.addColorStop(1, '#d97706');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, 0.8, 0, TAU);
  ctx.rect(-0.22, -0.22, 0.44, 0.44);
  ctx.fill('evenodd');
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.arc(0, 0, 0.62, 0, TAU);
  ctx.stroke();
};

const oilLamp: Draw = (ctx, turn) => {
  const flicker = Math.sin(turn * TAU);
  const lean = Math.sin(turn * TAU * 2) * 0.05;
  const tip = -0.92 - flicker * 0.05;

  const glow = ctx.createRadialGradient(0, -0.35, 0, 0, -0.35, 0.64);
  glow.addColorStop(0, `rgba(251, 146, 60, ${0.6 + flicker * 0.08})`);
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-1, -1, 2, 1.4);

  const clay = ctx.createLinearGradient(0, 0.1, 0, 0.8);
  clay.addColorStop(0, '#d9692b');
  clay.addColorStop(1, '#8a3412');
  ctx.fillStyle = clay;
  ctx.beginPath();
  ctx.moveTo(-0.86, 0.12);
  ctx.bezierCurveTo(-0.72, 0.62, -0.36, 0.8, 0, 0.8);
  ctx.bezierCurveTo(0.36, 0.8, 0.72, 0.62, 0.86, 0.12);
  ctx.fill();
  ctx.fillStyle = '#5f240c';
  ctx.strokeStyle = '#f59e4c';
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.ellipse(0, 0.12, 0.84, 0.17, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  for (const [x, y] of [
    [-0.44, 0.45],
    [-0.15, 0.53],
    [0.15, 0.53],
    [0.44, 0.45],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 0.06, 0, TAU);
    ctx.fill();
  }

  const flame = (color: string, half: number, top: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(lean, top);
    ctx.bezierCurveTo(half * 0.5, top + 0.35, half * 1.5, 0.12, 0, 0.13);
    ctx.bezierCurveTo(-half * 1.5, 0.12, -half * 0.5, top + 0.35, lean, top);
    ctx.fill();
  };
  flame('#f97316', 0.27, tip);
  flame('#fde047', 0.16, tip + 0.36);
};

const kolam: Draw = (ctx) => {
  const ring = (
    count: number,
    color: string,
    far: number,
    length: number,
    half: number
  ) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const angle = (i * TAU) / count;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(angle) * far,
        Math.sin(angle) * far,
        length,
        half,
        angle,
        0,
        TAU
      );
      ctx.fill();
    }
  };
  const disc = (color: string, radius: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
  };
  ring(8, '#db2777', 0.66, 0.3, 0.23);
  ring(8, '#f9a8d4', 0.7, 0.16, 0.1);
  disc('#7c3aed', 0.56);
  ring(8, '#facc15', 0.36, 0.2, 0.11);
  disc('#0d9488', 0.24);
  disc('#fff7ed', 0.11);
};

const marigold =
  (outer: string, inner: string): Draw =>
  (ctx) => {
    for (let ring = 0; ring < 4; ring++) {
      const radius = 0.66 - ring * 0.19;
      const petals = 13 - ring * 3;
      ctx.fillStyle = ring % 2 ? inner : outer;
      for (let i = 0; i < petals; i++) {
        const angle = ((i + ring / 2) * TAU) / petals;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          0.2,
          0,
          TAU
        );
        ctx.fill();
      }
    }
  };

const football: Draw = (ctx) => {
  const patch = (x: number, y: number, radius: number, turn: number) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = turn + (i * TAU) / 5;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 0.92, 0, TAU);
  ctx.clip();
  const shade = ctx.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1);
  shade.addColorStop(0, '#ffffff');
  shade.addColorStop(0.7, '#eef1f5');
  shade.addColorStop(1, '#b9c2cf');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.fillStyle = '#0b1120';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.06;
  patch(0, 0, 0.32, -Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i * TAU) / 5;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    patch(x * 0.84, y * 0.84, 0.24, angle + Math.PI);
    ctx.beginPath();
    ctx.moveTo(x * 0.32, y * 0.32);
    ctx.lineTo(x * 0.6, y * 0.6);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, 0.9, 0, TAU);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.1;
  ctx.stroke();
};

// The official crescent and 14-point star, on a flag 13440 wide and 6720 high.
const CRESCENT_AND_STAR =
  'm4200 720 107 732 414-613-222 706 639-373-506 540 738-59-690 267 690 267-738-59 506 540-639-373 222 706-414-613-107 732-107-732-414 613 222-706-639 373 506-540-738 59 690-267-690-267 738 59-506-540 639 373-222-706 414 613zm-600 30a1280 1280 0 1 0 0 2340 1440 1440 0 1 1 0-2340z';

function flatFlag() {
  const canvas = document.createElement('canvas');
  canvas.width = 224;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(canvas.width / 13440, canvas.height / 6720);
    for (let stripe = 0; stripe < 14; stripe++) {
      ctx.fillStyle = stripe % 2 ? '#ffffff' : '#cc0000';
      ctx.fillRect(0, stripe * 480, 13440, 480);
    }
    ctx.fillStyle = '#000066';
    ctx.fillRect(0, 0, 6720, 3840);
    ctx.fillStyle = '#ffcc00';
    ctx.fill(new Path2D(CRESCENT_AND_STAR));
  }
  return canvas;
}

// The flag on a stick, its cloth waving more the further it is from the stick.
const wavingFlag = (dark: boolean): Draw => {
  const flag = flatFlag();
  const strips = 56;
  const [left, top, wide, high] = [-0.84, -0.72, 1.74, 0.87];
  return (ctx, turn) => {
    ctx.strokeStyle = dark ? '#cbd5e1' : '#64748b';
    ctx.lineWidth = 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(left, top - 0.1);
    ctx.lineTo(left, 0.94);
    ctx.stroke();
    for (let strip = 0; strip < strips; strip++) {
      const along = strip / strips;
      const wave = (along * 1.25 - turn) * TAU;
      const loose = Math.min(along * 2.2, 1);
      const x = left + along * wide;
      const y = top + Math.sin(wave) * 0.085 * loose;
      const step = wide / strips + 0.008;
      ctx.drawImage(
        flag,
        along * flag.width,
        0,
        flag.width / strips,
        flag.height,
        x,
        y,
        step,
        high
      );
      const slope = Math.cos(wave) * loose;
      ctx.fillStyle =
        slope > 0
          ? `rgba(2, 6, 23, ${slope * 0.3})`
          : `rgba(255, 255, 255, ${slope * -0.14})`;
      ctx.fillRect(x, y, wide / strips, high);
    }
  };
};

const bungaRaya: Draw = (ctx) => {
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 5);
    const fill = ctx.createLinearGradient(0, 0, 0, -0.95);
    fill.addColorStop(0, '#5f0a18');
    fill.addColorStop(0.3, '#b91c2b');
    fill.addColorStop(0.7, '#ef3e4a');
    fill.addColorStop(1, '#ff7d80');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-0.16, -0.3, -0.56, -0.5, -0.45, -0.8);
    ctx.quadraticCurveTo(-0.3, -1.0, -0.08, -0.9);
    ctx.quadraticCurveTo(0.12, -1.02, 0.32, -0.9);
    ctx.bezierCurveTo(0.58, -0.68, 0.18, -0.3, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffe4e6';
  ctx.lineWidth = 0.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0.2, -0.2, 0.34, -0.52);
  ctx.stroke();
  ctx.fillStyle = '#fcd34d';
  for (const [x, y] of [
    [0.22, -0.4],
    [0.36, -0.36],
    [0.27, -0.55],
    [0.43, -0.5],
    [0.37, -0.66],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 0.075, 0, TAU);
    ctx.fill();
  }
};

/** What falls for each occasion. New Year has none: it gets fireworks. */
function recipesFor(occasion: OccasionId, dark: boolean): Recipe[] {
  switch (occasion) {
    case 'christmas': {
      const snow = dark ? '#ffffff' : '#7fa3d8';
      return [
        {
          density: 8,
          size: [3, 7.5],
          fall: [16, 40],
          sway: 9,
          spin: 0.5,
          lands: 0.6,
          sprites: [
            softFlake(snow),
            softFlake(snow),
            softFlake(snow),
            crystal(snow),
          ],
        },
      ];
    }
    case 'chinese-new-year':
      return [
        {
          density: 1.1,
          size: [5, 6.5],
          fall: [26, 42],
          sway: 10,
          spin: 1.2,
          tumble: true,
          lands: 0.4,
          sprites: [coin],
          twinkles: ['#fbbf24', '#f59e0b'],
        },
        {
          density: 0.75,
          size: [10, 13],
          fall: [20, 32],
          sway: 14,
          spin: 0.8,
          tumble: true,
          lands: 0.35,
          sprites: [angPow],
        },
        {
          density: 0.5,
          size: [19, 25],
          fall: [13, 20],
          sway: 6,
          spin: 0,
          swing: 0.16,
          lands: 0,
          spread: true,
          detail: 128,
          frames: 24,
          sprites: [lantern],
        },
      ];
    case 'raya':
      return [
        {
          density: 1,
          size: [13, 18],
          fall: [16, 26],
          sway: 8,
          spin: 0,
          swing: 0.32,
          lands: 0,
          sprites: [ketupat],
          twinkles: dark
            ? ['#fde68a', '#fbbf24', '#86efac']
            : ['#f59e0b', '#fbbf24', '#22c55e'],
        },
      ];
    case 'world-cup':
      return [
        {
          density: 0.7,
          size: [9, 12],
          fall: [30, 60],
          sway: 0,
          spin: 3,
          bounce: true,
          lands: 0,
          sprites: [football],
        },
      ];
    case 'merdeka':
      return [
        {
          density: 2.4,
          size: [4.5, 6.5],
          fall: [28, 48],
          sway: 12,
          spin: 1.8,
          tumble: true,
          lands: 0.35,
          sprites: [
            paper('#dc2626'),
            paper(dark ? '#f8fafc' : '#cbd5e1'),
            paper(dark ? '#3b82f6' : '#1d4ed8'),
            paper('#facc15'),
          ],
        },
        {
          density: 0.7,
          size: [10, 13.5],
          fall: [20, 32],
          sway: 12,
          spin: 0.7,
          lands: 0.4,
          sprites: [bungaRaya],
        },
        // Flags stay upright and never land: one lying down would be disrespectful.
        {
          density: 0.45,
          size: [21, 26],
          fall: [13, 19],
          sway: 6,
          spin: 0,
          swing: 0.09,
          lands: 0,
          spread: true,
          detail: 128,
          frames: 24,
          sprites: [wavingFlag(dark)],
        },
      ];
    case 'deepavali':
      return [
        {
          density: 1.3,
          size: [6, 8.5],
          fall: [22, 36],
          sway: 12,
          spin: 0.9,
          lands: 0.45,
          sprites: [
            marigold('#ea580c', '#fb923c'),
            marigold('#f59e0b', '#fcd34d'),
          ],
          twinkles: ['#fbbf24', '#f97316'],
        },
        {
          density: 0.45,
          size: [12, 16],
          fall: [18, 28],
          sway: 10,
          spin: 0.6,
          lands: 0,
          spread: true,
          sprites: [kolam],
        },
        {
          density: 0.45,
          size: [18, 23],
          fall: [13, 19],
          sway: 5,
          spin: 0,
          swing: 0.05,
          lands: 0,
          spread: true,
          detail: 128,
          frames: 24,
          sprites: [oilLamp],
        },
      ];
    default:
      return [];
  }
}

// Tail length in seconds, thickness and strength: a long faint streak with a bright head.
const TRAIL = [
  [0.2, 1, 0.4],
  [0.03, 2, 1],
];

const FIREWORKS = {
  dark: ['#fcd34d', '#fb7185', '#7dd3fc', '#bef264', '#d8b4fe'],
  light: ['#d97706', '#e11d48', '#0284c7', '#16a34a', '#9333ea'],
};

export function createScene(occasion: OccasionId, dark: boolean) {
  const recipes = recipesFor(occasion, dark);
  const sprites = new Map(
    recipes.map((recipe) => [
      recipe,
      recipe.sprites.map((draw) => paint(draw, recipe)),
    ])
  );
  const twinkleColors = recipes.flatMap((recipe) => recipe.twinkles ?? []);
  const colors = dark ? FIREWORKS.dark : FIREWORKS.light;
  let width = 0;
  let height = 0;
  let bar: Bar | null = null;
  let time = 0;
  let nextBurst = 0.3;
  let nextTwinkle = 0;
  let side = 1;
  let pieces: Piece[] = [];
  let sparks: Spark[] = [];
  const twinkles: { x: number; y: number; age: number; color: string }[] = [];

  // The top edge of the rounded bar at x, or null beside it.
  const edgeAt = (x: number) => {
    if (!bar || x < bar.left || x > bar.right) return null;
    const inset = Math.min(x - bar.left, bar.right - x);
    if (inset >= bar.radius) return bar.top;
    const run = bar.radius - inset;
    return bar.top + bar.radius - Math.sqrt(bar.radius ** 2 - run ** 2);
  };

  // The emptiest of a few random spots.
  const clearSpot = (from: Recipe, size: number) => {
    const others = pieces.filter((piece) => piece.from === from);
    const room = (x: number) =>
      Math.min(...others.map((piece) => Math.abs(piece.x - x)));
    return Array.from({ length: 10 }, () =>
      random(size + 6, width - size - 16)
    ).reduce((best, x) => (room(x) > room(best) ? x : best));
  };

  const add = (from: Recipe, anywhere: boolean) => {
    const depth = Math.random();
    const size = from.size[0] + (from.size[1] - from.size[0]) * depth;
    pieces.push({
      from,
      sprite: pick(sprites.get(from) ?? []),
      size,
      alpha: from.sway && !from.swing ? 0.55 + depth * 0.45 : 1,
      x: from.spread ? clearSpot(from, size) : random(-10, width + 10),
      y: anywhere ? random(-size, height) : random(-60, -size),
      vx: from.bounce ? random(-18, 18) : random(2, 9),
      vy: from.fall[0] + (from.fall[1] - from.fall[0]) * depth,
      sway: from.sway * random(0.6, 1.2),
      phase: random(0, TAU),
      angle: from.swing ? 0 : random(0, TAU),
      spin: random(-from.spin, from.spin),
      flip: from.tumble ? random(1.4, 2.8) : 0,
      lands: Math.random() < from.lands,
      rest: null,
    });
  };

  const movePiece = (piece: Piece, delta: number) => {
    const { from } = piece;
    if (piece.rest !== null) {
      piece.rest -= delta;
      return piece.rest > 0;
    }
    const before = piece.y;
    if (from.bounce) piece.vy += 190 * delta;
    piece.x +=
      (piece.vx + Math.sin(time * 1.3 + piece.phase) * piece.sway) * delta;
    piece.y += piece.vy * delta;
    piece.angle = from.swing
      ? Math.sin(time * 1.5 + piece.phase) * from.swing
      : piece.angle + piece.spin * delta;

    const edge = edgeAt(piece.x);
    if (edge !== null) {
      const foot = piece.size * (from.bounce ? 0.92 : 0.4);
      const touches = before + foot <= edge + 3 && piece.y + foot >= edge;
      if (touches && from.bounce && bar) {
        piece.y = edge - foot;
        piece.vy *= -0.62;
        const middle = (bar.left + bar.right) / 2;
        piece.vx += Math.sign(piece.x - middle || 1) * random(8, 26);
        piece.spin = piece.vx / 14;
      } else if (touches && piece.lands) {
        piece.y = edge - foot;
        piece.rest = random(2.5, 6);
      }
    }
    return piece.y < height + piece.size;
  };

  const drawPiece = (ctx: CanvasRenderingContext2D, piece: Piece) => {
    const fade = piece.rest === null ? 1 : Math.min(piece.rest / REST_FADE, 1);
    ctx.save();
    ctx.globalAlpha = piece.alpha * fade;
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    if (piece.flip) {
      const turn =
        piece.rest === null ? Math.cos(time * piece.flip + piece.phase) : 0.8;
      ctx.scale(1, Math.sign(turn || 1) * Math.max(Math.abs(turn), 0.2));
    }
    const frames = piece.sprite.length;
    const frame = Math.floor(time * frames + (piece.phase / TAU) * frames);
    ctx.drawImage(
      piece.sprite[frame % frames],
      -piece.size,
      -piece.size,
      piece.size * 2,
      piece.size * 2
    );
    ctx.restore();
  };

  const stepTwinkles = (ctx: CanvasRenderingContext2D, delta: number) => {
    if (!twinkleColors.length) return;
    nextTwinkle -= delta;
    if (nextTwinkle <= 0) {
      nextTwinkle = (random(0.1, 0.3) * 1200) / Math.max(width, 480);
      twinkles.push({
        x: random(0, width),
        y: random(4, height * 0.7),
        age: 0,
        color: pick(twinkleColors),
      });
    }
    for (let i = twinkles.length - 1; i >= 0; i--) {
      const twinkle = twinkles[i];
      twinkle.age += delta / 1.8;
      if (twinkle.age >= 1) {
        twinkles.splice(i, 1);
        continue;
      }
      const strength = Math.sin(twinkle.age * Math.PI);
      const reach = 5 * strength;
      ctx.globalAlpha = strength;
      ctx.fillStyle = twinkle.color;
      ctx.beginPath();
      for (let point = 0; point < 8; point++) {
        const radius = point % 2 ? reach * 0.22 : reach;
        const angle = (point * TAU) / 8;
        ctx.lineTo(
          twinkle.x + Math.cos(angle) * radius,
          twinkle.y + Math.sin(angle) * radius
        );
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const burst = () => {
    // Beside the bar when there is room, otherwise just under it.
    const room = bar ? Math.min(bar.left, width - bar.right) : 0;
    const wide = room > 90;
    side *= -1;
    const x = wide
      ? width / 2 + side * random(width / 2 - room + 30, width / 2 - 40)
      : random(width * 0.1, width * 0.9);
    const y = wide ? random(38, 105) : random(88, 112);
    const color = pick(colors);
    const second = pick(colors);
    const count = wide ? 90 : 60;
    const power = wide ? random(150, 210) : random(105, 140);
    for (let i = 0; i < count; i++) {
      const angle = random(0, TAU);
      const reach = Math.sqrt(random(0.08, 1));
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * reach * power,
        vy: Math.sin(angle) * reach * power,
        life: 0,
        span: random(1, 2),
        color: reach < 0.6 ? second : color,
      });
    }
  };

  const stepFireworks = (ctx: CanvasRenderingContext2D, delta: number) => {
    nextBurst -= delta;
    if (nextBurst <= 0) {
      nextBurst = Math.random() < 0.35 ? 0.2 : random(0.8, 1.6);
      burst();
    }
    const drag = Math.exp(-2.6 * delta);
    ctx.lineCap = 'round';
    sparks = sparks.filter((spark) => {
      spark.life += delta;
      if (spark.life >= spark.span) return false;
      spark.vx *= drag;
      spark.vy = spark.vy * drag + 26 * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      const left = 1 - spark.life / spark.span;
      const glitter = left < 0.5 ? random(0.35, 1) : 1;
      ctx.strokeStyle = spark.color;
      for (const [tail, thickness, alpha] of TRAIL) {
        ctx.globalAlpha = Math.min(left * 1.8, 1) * alpha * glitter;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(spark.x - spark.vx * tail, spark.y - spark.vy * tail);
        ctx.lineTo(spark.x, spark.y);
        ctx.stroke();
      }
      return true;
    });
    ctx.globalAlpha = 1;
  };

  return {
    setStage(nextWidth: number, nextHeight: number, nextBar: Bar | null) {
      const resized = nextWidth !== width || nextHeight !== height;
      width = nextWidth;
      height = nextHeight;
      bar = nextBar;
      if (!resized) return;
      pieces = [];
      const crowd = width < 768 ? 1.7 : 1;
      for (const recipe of recipes) {
        const count = Math.round((width / 100) * recipe.density * crowd);
        for (let i = 0; i < count; i++) add(recipe, !recipe.bounce);
      }
    },
    step(ctx: CanvasRenderingContext2D, delta: number) {
      time += delta;
      if (!recipes.length) {
        stepFireworks(ctx, delta);
        return;
      }
      stepTwinkles(ctx, delta);
      const gone: Recipe[] = [];
      pieces = pieces.filter((piece) => {
        const stays = movePiece(piece, delta);
        if (!stays) gone.push(piece.from);
        return stays;
      });
      for (const recipe of gone) add(recipe, false);
      for (const piece of pieces) drawPiece(ctx, piece);
    },
  };
}
