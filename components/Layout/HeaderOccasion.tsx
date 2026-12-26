'use client';

import dynamic from 'next/dynamic';
import { memo } from 'react';
import { useHeaderEffect } from '@components/Provider/HeaderEffectProvider';
import { occasionOn } from '@constants/occasions';
import { useMotionAllowed } from '@hooks/useCommon';

const OccasionCanvas = dynamic(() => import('./OccasionCanvas'), {
  ssr: false,
});

function HeaderOccasion() {
  const effect = useHeaderEffect();
  const motionAllowed = useMotionAllowed();
  if (!effect || !motionAllowed) return null;

  const occasion = effect === 'auto' ? occasionOn(new Date()) : effect;
  return occasion ? <OccasionCanvas occasion={occasion} /> : null;
}

export default memo(HeaderOccasion);
