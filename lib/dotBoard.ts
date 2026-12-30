type Span = [from: number, to: number];

const LEFT: Span = [0, 1];
const RIGHT: Span = [4, 5];
const MIDDLE: Span = [2, 3];
const FULL: Span = [0, 5];
const INNER: Span = [1, 4];
const BOTH = [LEFT, RIGHT];

/** Seven bands of two rows each. */
const GLYPHS: Record<string, { width: number; bands: Span[][] }> = {
  '0': { width: 6, bands: [[INNER], BOTH, BOTH, BOTH, BOTH, BOTH, [INNER]] },
  '1': {
    width: 6,
    bands: [[MIDDLE], [[0, 3]], [MIDDLE], [MIDDLE], [MIDDLE], [MIDDLE], [FULL]],
  },
  '2': {
    width: 6,
    bands: [[[0, 4]], [RIGHT], [RIGHT], [MIDDLE], [LEFT], [LEFT], [FULL]],
  },
  '3': {
    width: 6,
    bands: [[[0, 4]], [RIGHT], [RIGHT], [MIDDLE], [RIGHT], [RIGHT], [[0, 4]]],
  },
  '4': {
    width: 6,
    bands: [BOTH, BOTH, BOTH, [[1, 5]], [RIGHT], [RIGHT], [RIGHT]],
  },
  '5': {
    width: 6,
    bands: [[FULL], [LEFT], [LEFT], [[0, 4]], [RIGHT], [RIGHT], [[0, 4]]],
  },
  '6': {
    width: 6,
    bands: [[INNER], [LEFT], [LEFT], [[0, 4]], BOTH, BOTH, [INNER]],
  },
  '7': {
    width: 6,
    bands: [[FULL], [RIGHT], [RIGHT], [MIDDLE], [MIDDLE], [MIDDLE], [MIDDLE]],
  },
  '8': {
    width: 6,
    bands: [[INNER], BOTH, BOTH, [MIDDLE], BOTH, BOTH, [INNER]],
  },
  '9': {
    width: 6,
    bands: [[INNER], BOTH, BOTH, [[1, 5]], [RIGHT], [RIGHT], [INNER]],
  },
  ':': { width: 2, bands: [[], [], [LEFT], [], [LEFT], [], []] },
};

export const DIGIT_ROWS = 14;
const GAP = 2;
const BURST_MS = 1500;

const LOOK = {
  dark: {
    off: 'rgb(148 163 184 / 0.17)',
    lit: '#f8fafc',
    sparks: ['#a78bfa', '#60a5fa', '#4ade80', '#facc15'],
  },
  light: {
    off: 'rgb(100 116 139 / 0.17)',
    lit: '#111827',
    sparks: ['#8b5cf6', '#3b82f6', '#22c55e', '#eab308'],
  },
};

type Plot = (col: number, row: number, alpha: number) => void;

const textCols = (text: string) =>
  [...text].reduce((sum, char) => sum + GLYPHS[char].width + GAP, -GAP);

function eachDigitDot(text: string, plot: Plot) {
  let start = 0;
  for (const char of text) {
    const { width, bands } = GLYPHS[char];
    bands.forEach((spans, band) => {
      for (const [from, to] of spans)
        for (let col = from; col <= to; col++) {
          plot(start + col, band * 2, 1);
          plot(start + col, band * 2 + 1, 1);
        }
    });
    start += width + GAP;
  }
}

interface Burst {
  col: number;
  row: number;
  reach: number;
  dots: number;
  turn: number;
  color: string;
  /** 0 when it opens, faded out by 1.1. */
  age: number;
}

/** Two rings that open from one point, the outer one with a short tail. */
function eachSpark({ age, col, row, reach, dots, turn }: Burst, plot: Plot) {
  const open = 1 - (1 - Math.min(age, 1)) ** 3;
  const alpha = age < 0.65 ? 1 : Math.max(0, 1 - (age - 0.65) / 0.45);
  const drop = age * age * 2.5;
  const ring = (count: number, radius: number, from: number, glow: number) => {
    for (let i = 0; i < count; i++) {
      const angle = from + (i / count) * Math.PI * 2;
      plot(
        Math.round(col + Math.cos(angle) * radius),
        Math.round(row + Math.sin(angle) * radius + drop),
        glow
      );
    }
  };
  ring(dots, reach * open - 1.4, turn, alpha * 0.55);
  ring(dots, reach * open, turn, alpha);
  ring(Math.round(dots * 0.6), reach * open * 0.55, turn + 0.3, alpha);
}

const clockText = (left: number) => {
  const seconds = Math.ceil(left / 1000);
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');
};

interface BoardOptions {
  width: number;
  height: number;
  /** Space from one dot to the next, in pixels. */
  pitch: number;
  /** Where the digits start, in pixels from the top. */
  top: number;
  /** Midnight, in milliseconds. */
  target: number;
  year: number;
  dark: boolean;
  fireworks: boolean;
}

/** A board of dots that shows the time left, then the new year. */
export function createDotBoard(
  canvas: HTMLCanvasElement,
  options: BoardOptions
) {
  const { width, height, pitch, top, target, year, dark, fireworks } = options;
  const ctx = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  const backdropCtx = backdrop.getContext('2d');
  if (!ctx || !backdropCtx) return null;

  const look = LOOK[dark ? 'dark' : 'light'];
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  for (const layer of [canvas, backdrop]) {
    layer.width = Math.round(width * ratio);
    layer.height = Math.round(height * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  backdropCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

  // Every text is an even number of dots wide, so an even board centres it.
  const cols = Math.ceil(width / pitch / 2) * 2;
  const left = (width - cols * pitch) / 2;
  const offset = (top % pitch) - pitch;
  const rows = Math.ceil((height - offset) / pitch);
  const firstRow = Math.round((top - offset) / pitch);

  // The dots fade in below the menu, so its text stays easy to read.
  const strength = (row: number) =>
    Math.min(1, Math.max(0, (row / firstRow - 0.35) / 0.65));

  const dot = (
    layer: CanvasRenderingContext2D,
    col: number,
    row: number,
    size: number
  ) => {
    layer.beginPath();
    layer.arc(
      left + (col + 0.5) * pitch,
      offset + (row + 0.5) * pitch,
      pitch * size,
      0,
      Math.PI * 2
    );
    layer.fill();
  };

  backdropCtx.fillStyle = look.off;
  for (let row = 0; row < rows; row++) {
    backdropCtx.globalAlpha = strength(row);
    for (let col = 0; col < cols; col++) dot(backdropCtx, col, row, 0.34);
  }

  let bursts: Burst[] = [];
  let nextBurst = 300;
  let shown = '';

  const launch = (textWidth: number) => {
    // Beside the digits, so the time stays easy to read.
    const clear = textWidth / 2 + 4;
    const room = Math.max(4, cols / 2 - clear) * 0.9;
    const side = Math.random() < 0.5 ? -1 : 1;
    bursts.push({
      col: Math.round(cols / 2 + side * (clear + Math.random() * room)),
      row: Math.round(firstRow + DIGIT_ROWS * (0.1 + Math.random() * 0.7)),
      reach: 7 + Math.random() * 5,
      dots: 12 + Math.floor(Math.random() * 6),
      turn: Math.random() * Math.PI * 2,
      color: look.sparks[Math.floor(Math.random() * look.sparks.length)],
      age: 0,
    });
  };

  return {
    step(elapsed: number) {
      const remaining = target - Date.now();
      const over = remaining <= 0;
      const text = over ? String(year) : clockText(remaining);
      const textWidth = textCols(text);
      const hadBursts = bursts.length > 0;

      if (fireworks) {
        nextBurst -= elapsed;
        if (nextBurst <= 0) {
          launch(textWidth);
          nextBurst = over
            ? 240 + Math.random() * 260
            : 900 + Math.random() * 900;
        }
        for (const burst of bursts) burst.age += elapsed / BURST_MS;
        bursts = bursts.filter((burst) => burst.age < 1.1);
      }
      if (text === shown && !hadBursts && !bursts.length) return;
      shown = text;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(backdrop, 0, 0, width, height);
      for (const burst of bursts) {
        ctx.fillStyle = burst.color;
        eachSpark(burst, (col, row, alpha) => {
          ctx.globalAlpha = alpha * strength(row);
          dot(ctx, col, row, 0.38);
        });
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = look.lit;
      const start = (cols - textWidth) / 2;
      eachDigitDot(text, (col, row) =>
        dot(ctx, start + col, firstRow + row, 0.42)
      );
    },
  };
}
