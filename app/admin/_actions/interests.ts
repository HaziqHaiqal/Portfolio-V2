'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertInterest, deleteInterest, PORTFOLIO_TAG } from '@lib/data';
import type { Interest, NullableWritable } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/interests');
}

export async function upsertInterestAction(
  row: NullableWritable<Interest> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await upsertInterest(db, row);
    refresh();
    return result;
  });
}

export async function deleteInterestAction(id: string) {
  return adminAction(async (db) => {
    await deleteInterest(db, id);
    refresh();
  });
}
