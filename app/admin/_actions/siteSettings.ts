'use server';

import { updateTag } from 'next/cache';
import { updateSiteSettings, SITE_SETTINGS_TAG } from '@lib/data';
import { isHeaderEffect } from '@constants/occasions';
import type { SiteSettings } from '@lib/supabase';
import { adminAction, AdminActionError } from './auth';

export async function updateSiteSettingsAction(settings: SiteSettings) {
  return adminAction(async (db) => {
    if (!isHeaderEffect(settings.header_effect)) {
      throw new AdminActionError('Pick one of the themes on the list.');
    }
    const result = await updateSiteSettings(db, {
      header_effect_enabled: Boolean(settings.header_effect_enabled),
      header_effect: settings.header_effect,
    });
    updateTag(SITE_SETTINGS_TAG);
    return result;
  });
}
