'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import {
  deletePromoCode,
  FEATURED_PROMOS_TAG,
  setPromoCodeUses,
  upsertPromoCode,
} from '@lib/data';
import type { NullableWritable, PromoCode } from '@lib/supabase';
import { normalizePromoCode, PROMO_CODE_PATTERN } from '@lib/promo';
import { adminAction, AdminActionError } from './auth';

function refresh() {
  revalidatePath('/admin/promo-codes');
  revalidateTag(FEATURED_PROMOS_TAG, 'max');
}

export async function upsertPromoCodeAction(
  row: NullableWritable<PromoCode> & { id?: string }
) {
  const code = normalizePromoCode(row.code ?? '');
  return adminAction(
    async (db) => {
      if (!PROMO_CODE_PATTERN.test(code)) {
        throw new AdminActionError(
          'Codes are 3–32 characters: letters, numbers, dashes or underscores.'
        );
      }
      const result = await upsertPromoCode(db, { ...row, code });
      refresh();
      return result;
    },
    { duplicate: `${code} already exists.` }
  );
}

export async function setPromoCodeUsesAction(id: string, uses: number) {
  return adminAction(async (db) => {
    const result = await setPromoCodeUses(
      db,
      id,
      Math.max(0, Math.floor(uses))
    );
    refresh();
    return result;
  });
}

export async function deletePromoCodeAction(id: string) {
  return adminAction(async (db) => {
    await deletePromoCode(db, id);
    refresh();
  });
}
