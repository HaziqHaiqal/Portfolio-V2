'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { newYearOn, type HeaderEffect } from '@constants/occasions';

const HeaderEffectContext = createContext<HeaderEffect | null>(null);

export const useHeaderEffect = () => useContext(HeaderEffectContext);

/** The New Year countdown, when the festive theme is on and it is time for it. */
export function useNewYear() {
  const effect = useHeaderEffect();
  return effect === 'auto' || effect === 'new-year'
    ? newYearOn(new Date())
    : null;
}

export function HeaderEffectProvider({
  effect,
  children,
}: {
  /** Null when it is switched off in the admin. */
  effect: HeaderEffect | null;
  children: ReactNode;
}) {
  return (
    <HeaderEffectContext.Provider value={effect}>
      {children}
    </HeaderEffectContext.Provider>
  );
}
