'use client';

import { useEffect } from 'react';
import { isIdleOver } from '@lib/adminIdle';

const EVERY = 60_000;

let last = 0;
let latest: Promise<void> = Promise.resolve();

async function ping() {
  try {
    const response = await fetch('/admin/session', {
      method: 'POST',
      headers: { 'x-touch-points': String(navigator.maxTouchPoints) },
      redirect: 'manual',
      cache: 'no-store',
    });
    if (response.status === 401 || response.type === 'opaqueredirect') {
      window.location.replace('/login?ended=1');
    }
  } catch {
    // Offline: the next check tries again.
  }
}

/** Notes this browser under Devices, at most once a minute. */
export function noteThisDevice() {
  // Once the idle time is over, IdleLogout does the logging out.
  if (!document.hidden && !isIdleOver() && Date.now() - last >= EVERY) {
    last = Date.now();
    latest = ping();
  }
  return latest;
}

/** Keeps this browser noted, and leaves the admin once it has been removed. */
export function DeviceKeeper() {
  useEffect(() => {
    // A new login in the same tab is a new session, so it is noted straight away.
    last = 0;
    noteThisDevice();
    const timer = window.setInterval(noteThisDevice, 5_000);
    document.addEventListener('visibilitychange', noteThisDevice);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', noteThisDevice);
    };
  }, []);

  return null;
}
