import type { SupabaseClient } from '@supabase/supabase-js';

/** The object path inside `bucket` for one of this project's public file URLs, or null for any other URL. */
export function storagePath(
  url: string | null | undefined,
  bucket: string
): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prefix = `${base}/storage/v1/object/public/${bucket}/`;
  if (!base || !url?.startsWith(prefix)) return null;
  return decodeURIComponent(url.slice(prefix.length).split('?')[0]);
}

/** Removes files after their rows are gone; a failure only leaves an unused file behind. */
export async function removeStorageFiles(
  db: SupabaseClient,
  bucket: string,
  paths: (string | null | undefined)[]
) {
  const names = paths.filter((p): p is string => Boolean(p));
  if (names.length === 0) return;
  const { error } = await db.storage.from(bucket).remove(names);
  if (error) console.warn(`Could not remove files from ${bucket}:`, error);
}
