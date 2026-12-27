'use client';

import dynamic from 'next/dynamic';

// Its code loads separately, but the server already sends the card with all its labels.
const ActivityOverview = dynamic(() => import('@components/ActivityOverview'));

export default function ActivitySlot() {
  return <ActivityOverview />;
}
