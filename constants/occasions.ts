export type OccasionId =
  | 'christmas'
  | 'new-year'
  | 'chinese-new-year'
  | 'raya'
  | 'world-cup'
  | 'merdeka'
  | 'deepavali';

/** Automatic follows the calendar; anything else stays on until it is changed. */
export type HeaderEffect = 'auto' | OccasionId;

interface Today {
  /** YYYY-MM-DD */
  iso: string;
  /** MMDD as a number, so 1226 is 26 December. */
  md: number;
  /** Month and day in another calendar, as MMDD. */
  lunar: (calendar: 'chinese' | 'islamic-umalqura') => number;
}

const TIME_ZONE = 'Asia/Kuala_Lumpur';

const between = (value: number, from: number, to: number) =>
  value >= from && value <= to;

// These follow no calendar the browser knows, so later years are added by hand.
const DEEPAVALI = ['2027-10-28', '2028-10-17', '2029-11-05', '2030-10-26'];
const WORLD_CUPS = [
  ['2027-06-24', '2027-07-25'],
  ['2030-06-08', '2030-07-21'],
];

const DAY = 86_400_000;
const daysBetween = (a: string, b: string) =>
  Math.abs(Date.parse(a) - Date.parse(b)) / DAY;

// The lunar dates can be a day out from the official ones, so each range starts early.
export const OCCASIONS: {
  id: OccasionId;
  label: string;
  isOn: (today: Today) => boolean;
}[] = [
  {
    id: 'christmas',
    label: 'Christmas',
    isOn: ({ md }) => between(md, 1215, 1227),
  },
  {
    id: 'new-year',
    label: 'New Year',
    isOn: ({ md }) => md >= 1228 || md <= 103,
  },
  {
    id: 'chinese-new-year',
    label: 'Chinese New Year',
    isOn: ({ lunar }) => {
      const md = lunar('chinese');
      return md >= 1227 || md <= 115;
    },
  },
  {
    id: 'raya',
    label: 'Hari Raya',
    isOn: ({ lunar }) => between(lunar('islamic-umalqura'), 928, 1014),
  },
  {
    id: 'world-cup',
    label: 'World Cup',
    isOn: ({ iso }) =>
      WORLD_CUPS.some(([start, end]) => iso >= start && iso <= end),
  },
  {
    id: 'merdeka',
    label: 'Merdeka',
    isOn: ({ md }) => between(md, 825, 901) || between(md, 913, 916),
  },
  {
    id: 'deepavali',
    label: 'Deepavali',
    isOn: ({ iso }) => DEEPAVALI.some((day) => daysBetween(day, iso) <= 4),
  },
];

const isoFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const lunarFormat = (calendar: string) =>
  new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
    timeZone: TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
  });
const LUNAR = {
  chinese: lunarFormat('chinese'),
  'islamic-umalqura': lunarFormat('islamic-umalqura'),
};

function dayOf(date: Date): Today {
  const iso = isoFormat.format(date);
  return {
    iso,
    md: Number(iso.slice(5).replace('-', '')),
    lunar: (calendar) => {
      const parts = LUNAR[calendar].formatToParts(date);
      const read = (type: string) =>
        parseInt(parts.find((part) => part.type === type)?.value ?? '0', 10);
      return read('month') * 100 + read('day');
    },
  };
}

export function occasionOn(date: Date): OccasionId | null {
  const today = dayOf(date);
  const matches = OCCASIONS.filter((occasion) => occasion.isOn(today));
  // Two festivals at once (Chinese New Year and Raya in 2029) take turns by day.
  return matches[(today.md % 100) % matches.length]?.id ?? null;
}

export interface NewYear {
  year: number;
  /** Its first moment in Malaysia, in milliseconds. */
  target: number;
}

/** The year being counted down to on 31 December, and welcomed on 1 January. */
export function newYearOn(date: Date): NewYear | null {
  const { iso, md } = dayOf(date);
  if (md !== 1231 && md !== 101) return null;
  const year = Number(iso.slice(0, 4)) + (md === 1231 ? 1 : 0);
  return { year, target: Date.parse(`${year}-01-01T00:00:00+08:00`) };
}

const YEARS_AHEAD = 4;

/** When each occasion is next on, counting from the given day. */
export function upcomingRuns(from: Date) {
  const runs: Partial<Record<OccasionId, { start: Date; end: Date }>> = {};
  const open = new Set(OCCASIONS);
  for (let i = 0; i < YEARS_AHEAD * 366 && open.size; i++) {
    const date = new Date(from.getTime() + i * DAY);
    const today = dayOf(date);
    for (const occasion of open) {
      const run = runs[occasion.id];
      if (occasion.isOn(today)) {
        if (run) run.end = date;
        else runs[occasion.id] = { start: date, end: date };
      } else if (run) open.delete(occasion);
    }
  }
  return runs;
}

export const isHeaderEffect = (value: unknown): value is HeaderEffect =>
  value === 'auto' || OCCASIONS.some((occasion) => occasion.id === value);
