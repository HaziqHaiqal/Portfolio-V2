import type { OccasionId } from '@constants/occasions';

interface Bar {
  left: number;
  right: number;
  top: number;
  radius: number;
}

interface Piece {
  sprite: HTMLCanvasElement;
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

type Draw = (ctx: CanvasRenderingContext2D) => void;

interface Recipe {
  /** Pieces on screen for every 100px of width. */
  density: number;
  size: [number, number];
  fall: [number, number];
  sway: number;
  spin: number;
  tumble?: boolean;
  swing?: boolean;
  bounce?: boolean;
  lands: number;
  sprites: Draw[];
  twinkles?: string[];
}

const TAU = Math.PI * 2;
const SPRITE = 64;
const REST_FADE = 0.9;

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

// Every drawing works in a box from -1 to 1.
function paint(draw: Draw) {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(SPRITE / 2, SPRITE / 2);
    ctx.scale(SPRITE / 2, SPRITE / 2);
    draw(ctx);
  }
  return canvas;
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

const petal =
  (base: string, tip: string): Draw =>
  (ctx) => {
    const fill = ctx.createLinearGradient(0, 0.9, 0, -0.9);
    fill.addColorStop(0, base);
    fill.addColorStop(1, tip);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 0.9);
    ctx.bezierCurveTo(-0.95, 0.35, -0.75, -0.75, -0.2, -0.88);
    ctx.quadraticCurveTo(-0.05, -0.85, 0, -0.62);
    ctx.quadraticCurveTo(0.05, -0.85, 0.2, -0.88);
    ctx.bezierCurveTo(0.75, -0.75, 0.95, 0.35, 0, 0.9);
    ctx.fill();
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

function recipeFor(occasion: OccasionId, dark: boolean): Recipe | null {
  switch (occasion) {
    case 'christmas': {
      const snow = dark ? '#ffffff' : '#7fa3d8';
      return {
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
      };
    }
    case 'chinese-new-year':
      return {
        density: 3.2,
        size: [5.5, 9],
        fall: [20, 36],
        sway: 16,
        spin: 1.1,
        tumble: true,
        lands: 0.4,
        sprites: [
          petal('#d6336c', '#f9a8c4'),
          petal('#e0315a', '#fb8fa9'),
          petal('#c81e3a', '#ef5a6f'),
        ],
        twinkles: ['#fbbf24', '#f59e0b'],
      };
    case 'raya':
      return {
        density: 1,
        size: [13, 18],
        fall: [16, 26],
        sway: 8,
        spin: 0,
        swing: true,
        lands: 0,
        sprites: [ketupat],
        twinkles: dark
          ? ['#fde68a', '#fbbf24', '#86efac']
          : ['#f59e0b', '#fbbf24', '#22c55e'],
      };
    case 'world-cup':
      return {
        density: 0.7,
        size: [9, 12],
        fall: [30, 60],
        sway: 0,
        spin: 3,
        bounce: true,
        lands: 0,
        sprites: [football],
      };
    case 'merdeka':
      return {
        density: 4,
        size: [5, 7.5],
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
      };
    case 'deepavali':
      return {
        density: 3.4,
        size: [5.5, 8.5],
        fall: [20, 36],
        sway: 14,
        spin: 1.3,
        tumble: true,
        lands: 0.45,
        sprites: [
          petal('#ea580c', '#fb923c'),
          petal('#f59e0b', '#fcd34d'),
          petal('#db2777', '#f472b6'),
        ],
        twinkles: ['#fbbf24', '#f97316'],
      };
    default:
      return null;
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
  const recipe = recipeFor(occasion, dark);
  const sprites = recipe?.sprites.map(paint) ?? [];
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

  const add = (from: Recipe, anywhere: boolean) => {
    const depth = Math.random();
    const size = from.size[0] + (from.size[1] - from.size[0]) * depth;
    pieces.push({
      sprite: pick(sprites),
      size,
      alpha: from.sway && !from.swing ? 0.55 + depth * 0.45 : 1,
      x: random(-10, width + 10),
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

  const movePiece = (piece: Piece, from: Recipe, delta: number) => {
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
      ? Math.sin(time * 1.5 + piece.phase) * 0.32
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
    ctx.drawImage(
      piece.sprite,
      -piece.size,
      -piece.size,
      piece.size * 2,
      piece.size * 2
    );
    ctx.restore();
  };

  const stepTwinkles = (
    ctx: CanvasRenderingContext2D,
    from: Recipe,
    delta: number
  ) => {
    if (!from.twinkles) return;
    nextTwinkle -= delta;
    if (nextTwinkle <= 0) {
      nextTwinkle = (random(0.1, 0.3) * 1200) / Math.max(width, 480);
      twinkles.push({
        x: random(0, width),
        y: random(4, height * 0.7),
        age: 0,
        color: pick(from.twinkles),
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
      if (!recipe || !resized) return;
      pieces = [];
      const crowd = width < 768 ? 1.7 : 1;
      const count = Math.round((width / 100) * recipe.density * crowd);
      for (let i = 0; i < count; i++) add(recipe, !recipe.bounce);
    },
    step(ctx: CanvasRenderingContext2D, delta: number) {
      time += delta;
      if (!recipe) {
        stepFireworks(ctx, delta);
        return;
      }
      stepTwinkles(ctx, recipe, delta);
      const total = pieces.length;
      pieces = pieces.filter((piece) => movePiece(piece, recipe, delta));
      while (pieces.length < total) add(recipe, false);
      for (const piece of pieces) drawPiece(ctx, piece);
    },
  };
}
