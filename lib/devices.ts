import type { SupabaseClient } from '@supabase/supabase-js';

export const DEVICE_COOKIE = 'admin_device';

// Kept after logging out, so one browser stays one line however often it logs in.
export const deviceCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/admin',
  maxAge: 60 * 60 * 24 * 400,
} as const;

export interface Device {
  id: string;
  name: string;
  browser: string;
  place: string;
  lastSeen: string;
  signedIn: boolean;
  here: boolean;
}

export interface OlderLogins {
  count: number;
  names: string[];
  lastSeen: string;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\/|OPT\/|OPiOS\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const UNKNOWN = 'Unknown device';

function deviceName(agent: string, touchPoints: number) {
  if (/iPhone/.test(agent)) return 'iPhone';
  // An iPad says it is a Mac; only its touch screen gives it away.
  if (/iPad/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1))
    return 'iPad';
  if (/Android/.test(agent))
    return /Mobile/.test(agent) ? 'Android phone' : 'Android tablet';
  if (/Macintosh/.test(agent)) return 'Mac';
  if (/Windows/.test(agent)) return 'Windows computer';
  if (/CrOS/.test(agent)) return 'Chromebook';
  if (/Linux/.test(agent)) return 'Linux computer';
  return UNKNOWN;
}

export const describeDevice = (agent: string, touchPoints = 0) => ({
  name: deviceName(agent, touchPoints),
  browser: BROWSERS.find(([pattern]) => pattern.test(agent))?.[1] ?? '',
});

// ISO 3166-2:MY codes, which is how Vercel names a state.
const STATES: Record<string, string> = {
  '01': 'Johor',
  '02': 'Kedah',
  '03': 'Kelantan',
  '04': 'Melaka',
  '05': 'Negeri Sembilan',
  '06': 'Pahang',
  '07': 'Pulau Pinang',
  '08': 'Perak',
  '09': 'Perlis',
  '10': 'Selangor',
  '11': 'Terengganu',
  '12': 'Sabah',
  '13': 'Sarawak',
  '14': 'Kuala Lumpur',
  '15': 'Labuan',
  '16': 'Putrajaya',
};

function decoded(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return '';
  }
}

/** "Petaling Jaya, Selangor", or the city and country outside Malaysia. Empty when not on Vercel. */
export function describePlace(headers: Headers) {
  const country = headers.get('x-vercel-ip-country') ?? '';
  if (!/^[A-Z]{2}$/.test(country)) return '';
  const region = headers.get('x-vercel-ip-country-region') ?? '';
  const state = country === 'MY' && STATES[region.padStart(2, '0')];
  const area =
    state ||
    (new Intl.DisplayNames('en', { type: 'region' }).of(country) ?? '');
  const city = decoded(headers.get('x-vercel-ip-city') ?? '');
  return [...new Set([city, area])].filter(Boolean).join(', ');
}

/** False only when the database says this login was removed; a failed call never logs anyone out. */
export async function noteDevice(
  db: SupabaseClient,
  id: string,
  device: Pick<Device, 'name' | 'browser' | 'place'>
) {
  const { data, error } = await db.rpc('note_device', {
    device: id,
    device_name: device.name,
    device_browser: device.browser,
    device_place: device.place,
  });
  if (error) console.error('Could not note this device:', error);
  return data !== false;
}

interface DeviceRow {
  id: string;
  name: string;
  browser: string;
  place: string;
  agent: string;
  last_seen: string;
  signed_in: boolean;
  here: boolean;
  tracked: boolean;
}

export async function listDevices(
  db: SupabaseClient
): Promise<{ devices: Device[]; older: OlderLogins | null }> {
  const { data, error } = await db.rpc('list_devices');
  if (error) throw error;
  const rows = (data as DeviceRow[]).toSorted((a, b) =>
    b.last_seen.localeCompare(a.last_seen)
  );

  const devices = rows
    .filter((row) => row.tracked || row.here)
    .map((row) => ({
      id: row.id,
      ...(row.tracked
        ? { name: row.name, browser: row.browser }
        : describeDevice(row.agent)),
      place: row.place,
      lastSeen: row.last_seen,
      signedIn: row.signed_in,
      here: row.here,
    }))
    .sort((a, b) => Number(b.here) - Number(a.here));

  const old = rows.filter((row) => !row.tracked && !row.here);
  const names = old.map((row) => describeDevice(row.agent).name);
  return {
    devices,
    older: old.length
      ? {
          count: old.length,
          names: [...new Set(names)].filter((name) => name !== UNKNOWN),
          lastSeen: old[0].last_seen,
        }
      : null,
  };
}
