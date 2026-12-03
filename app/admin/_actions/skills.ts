'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertSkill, deleteSkill, PORTFOLIO_TAG } from '@lib/data';
import type { NullableWritable, Skill } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/skills');
}

export async function upsertSkillAction(
  row: NullableWritable<Skill> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await upsertSkill(db, row);
    refresh();
    return result;
  });
}

export async function deleteSkillAction(id: string) {
  return adminAction(async (db) => {
    await deleteSkill(db, id);
    refresh();
  });
}
