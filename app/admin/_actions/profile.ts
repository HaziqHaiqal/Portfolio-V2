'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { updateProfile, upsertProfile, PORTFOLIO_TAG } from '@lib/data';
import type { NullableWritable, Profile } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/profile');
}

export async function updateProfileAction(
  id: string,
  patch: NullableWritable<Profile>
) {
  return adminAction(async (db) => {
    const result = await updateProfile(db, id, patch);
    refresh();
    return result;
  });
}

export async function upsertProfileAction(row: NullableWritable<Profile>) {
  return adminAction(async (db) => {
    const result = await upsertProfile(db, row);
    refresh();
    return result;
  });
}
