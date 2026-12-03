'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertEducation, deleteEducation, PORTFOLIO_TAG } from '@lib/data';
import type { Education, NullableWritable } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/education');
}

export async function upsertEducationAction(
  row: NullableWritable<Education> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await upsertEducation(db, row);
    refresh();
    return result;
  });
}

export async function deleteEducationAction(id: string) {
  return adminAction(async (db) => {
    await deleteEducation(db, id);
    refresh();
  });
}
