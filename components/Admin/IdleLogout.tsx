'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@components/ui/button';
import {
  ANSWER_WITHIN,
  IDLE_AFTER,
  clearActivity,
  idleFor,
  noteActivity,
} from '@lib/adminIdle';
import { createBrowserSupabase } from '@lib/supabase/browser';
import { Modal } from './shared/Modal';

const NOTE_EVERY = 5_000;
const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll'];
const RING = 2 * Math.PI * 28;

/** Asks "Still there?" after a quiet spell, and logs out when nobody answers. */
export function IdleLogout() {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const leaving = useRef(false);

  const logOut = useCallback(async (to: string) => {
    if (leaving.current) return;
    leaving.current = true;
    // Cleared first: even if the sign out below fails, the server refuses this login.
    clearActivity();
    await Promise.race([
      createBrowserSupabase().auth.signOut({ scope: 'local' }),
      new Promise((resolve) => setTimeout(resolve, 3_000)),
    ]).catch(() => {});
    window.location.replace(to);
  }, []);

  useEffect(() => {
    let noted = 0;

    const check = () => {
      if (leaving.current) return;
      const left = IDLE_AFTER + ANSWER_WITHIN - idleFor();
      if (left <= 0) logOut('/login?ended=idle');
      else
        setSecondsLeft(left <= ANSWER_WITHIN ? Math.ceil(left / 1000) : null);
    };

    // Once the popup is due, only its buttons count as an answer.
    const onActivity = () => {
      if (Date.now() - noted < NOTE_EVERY || idleFor() >= IDLE_AFTER) return;
      noted = Date.now();
      noteActivity();
    };

    onActivity();
    const timer = window.setInterval(check, 1_000);
    const options = { capture: true, passive: true };
    ACTIVITY.forEach((name) =>
      window.addEventListener(name, onActivity, options)
    );
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      ACTIVITY.forEach((name) =>
        window.removeEventListener(name, onActivity, options)
      );
      document.removeEventListener('visibilitychange', check);
    };
  }, [logOut]);

  const stay = () => {
    if (leaving.current) return;
    noteActivity();
    setSecondsLeft(null);
  };

  const shown = secondsLeft ?? 0;
  const clock = `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`;

  return (
    <Modal
      open={secondsLeft !== null}
      onOpenChange={(open) => !open && stay()}
      title="Still there?"
      className="max-w-sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => logOut('/login')}>
            Log out
          </Button>
          <Button size="sm" onClick={stay}>
            Stay logged in
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-4">
        <div role="timer" className="relative size-16 shrink-0">
          <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden>
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              strokeWidth="4"
              className="stroke-secondary"
            />
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - (shown * 1000) / ANSWER_WITHIN)}
              className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
            />
          </svg>
          <span className="admin-display absolute inset-0 flex items-center justify-center text-lg font-semibold tabular-nums text-foreground">
            {clock}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          You&apos;ll be logged out when the time runs out. Anything you
          haven&apos;t saved will be lost.
        </p>
      </div>
    </Modal>
  );
}
