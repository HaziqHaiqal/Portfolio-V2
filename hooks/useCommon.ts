'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { useTheme } from '@components/Provider/ThemeProvider';

const emptySubscribe = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
export function useMotionAllowed() {
  return useSyncExternalStore(
    subscribeMotion,
    () => !window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
}

export function useCurrentTime(updateInterval = 1000) {
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const mounted = useHydrated();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, updateInterval);
    return () => clearInterval(timer);
  }, [updateInterval]);

  return { currentTime, mounted };
}

/** Where the countdown would start to slide behind the header. */
export const COUNTDOWN_LEAVES_AT = 16;

export function useScrolledPast(distance: number) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const update = () => setPast(window.scrollY > distance);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [distance]);

  return past;
}

export function useKeyboardShortcuts() {
  const { toggleDarkMode } = useTheme();

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'd') {
        event.preventDefault();
        toggleDarkMode();
      }

      if (event.key === 'Escape') {
        window.dispatchEvent(new CustomEvent('closeModal'));
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [toggleDarkMode]);
}
