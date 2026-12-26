'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { HeaderEffect } from '@constants/occasions';

const HeaderEffectContext = createContext<HeaderEffect | null>(null);

export const useHeaderEffect = () => useContext(HeaderEffectContext);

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
