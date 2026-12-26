export const IDLE_AFTER = 15 * 60_000;
export const ANSWER_WITHIN = 3 * 60_000;

// Holds the time of the last activity and expires by itself, so the server only
// has to check that it exists and never compares its clock with the browser's.
export const ACTIVE_COOKIE = 'admin_active';

const LIFETIME = Math.ceil((IDLE_AFTER + ANSWER_WITHIN) / 1000) + 30;

function write(value: string, maxAge: number) {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${ACTIVE_COOKIE}=${value}; path=/; max-age=${maxAge}; samesite=lax${secure}`;
}

export const noteActivity = () => write(String(Date.now()), LIFETIME);
export const clearActivity = () => write('', 0);

/** Milliseconds since the last activity in any tab. */
export function idleFor() {
  const saved = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${ACTIVE_COOKIE}=`));
  return Date.now() - Number(saved?.slice(ACTIVE_COOKIE.length + 1) ?? 0);
}

export const isIdleOver = () => idleFor() >= IDLE_AFTER + ANSWER_WITHIN;
