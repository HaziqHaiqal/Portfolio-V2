'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { upsertCompany, deleteCompany, PORTFOLIO_TAG } from '@lib/data';
import type { Company, NullableWritable } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/companies');
}

export async function upsertCompanyAction(
  row: NullableWritable<Company> & { id?: string },
  mode: 'create' | 'update' = 'update'
) {
  return adminAction(
    async (db) => {
      const result = await upsertCompany(db, row, mode);
      refresh();
      return result;
    },
    { duplicate: `"${row.name?.trim()}" already exists.` }
  );
}

export async function deleteCompanyAction(id: string) {
  return adminAction(
    async (db) => {
      await deleteCompany(db, id);
      refresh();
    },
    {
      inUse:
        'This company is linked to roles in Experience. Remove those roles first.',
    }
  );
}
