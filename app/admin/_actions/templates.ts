'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertTemplate, deleteTemplate, TEMPLATES_TAG } from '@lib/data';
import type { NullableWritable, WebsiteTemplate } from '@lib/supabase';
import { adminAction, AdminActionError } from './auth';

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function refresh() {
  revalidateTag(TEMPLATES_TAG, 'max');
  revalidatePath('/admin/templates');
}

export async function upsertTemplateAction(
  row: NullableWritable<WebsiteTemplate> & { id?: string },
  mode: 'create' | 'update' = 'update'
) {
  return adminAction(
    async (db) => {
      if (row.slug !== undefined && !SLUG_PATTERN.test(row.slug ?? '')) {
        throw new AdminActionError(
          'The slug can only use lowercase letters, numbers and single dashes.'
        );
      }
      const result = await upsertTemplate(db, row, mode);
      refresh();
      return result;
    },
    { duplicate: `The slug "${row.slug}" is already used.` }
  );
}

export async function deleteTemplateAction(id: string) {
  return adminAction(async (db) => {
    await deleteTemplate(db, id);
    refresh();
  });
}
