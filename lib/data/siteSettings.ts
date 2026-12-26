import { unstable_cache } from 'next/cache';
import { isHeaderEffect, type HeaderEffect } from '@constants/occasions';
import type { SiteSettings } from '@lib/supabase';
import type { DB } from './types';

export const SITE_SETTINGS_TAG = 'site-settings';

const COLUMNS = 'header_effect_enabled, header_effect';

export async function getSiteSettings(db: DB): Promise<SiteSettings> {
  const { data, error } = await db
    .from('site_settings')
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return data as SiteSettings;
}

// Builds its own client: cookies() is illegal inside a cache scope.
const getCachedSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const { createPublicSupabase } = await import('@lib/supabase/public');
    return getSiteSettings(createPublicSupabase());
  },
  ['site-settings'],
  { tags: [SITE_SETTINGS_TAG], revalidate: 3600 }
);

/** Null when switched off, or when the settings can't be read. */
export async function getHeaderEffect(): Promise<HeaderEffect | null> {
  try {
    const settings = await getCachedSiteSettings();
    if (!settings.header_effect_enabled) return null;
    return isHeaderEffect(settings.header_effect)
      ? settings.header_effect
      : 'auto';
  } catch (error) {
    console.error('Could not load site settings:', error);
    return null;
  }
}

export async function updateSiteSettings(
  db: DB,
  patch: SiteSettings
): Promise<SiteSettings> {
  const { data, error } = await db
    .from('site_settings')
    .update(patch)
    .eq('id', true)
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return data as SiteSettings;
}
