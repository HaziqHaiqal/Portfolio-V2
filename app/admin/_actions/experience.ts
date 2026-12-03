'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertExperience, deleteExperience, PORTFOLIO_TAG } from '@lib/data';
import type { Experience, NullableWritable } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/experience');
}

export async function upsertExperienceAction(
  row: NullableWritable<Experience> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await upsertExperience(db, row);
    refresh();
    return result;
  });
}

export async function deleteExperienceAction(id: string) {
  return adminAction(async (db) => {
    await deleteExperience(db, id);
    refresh();
  });
}
