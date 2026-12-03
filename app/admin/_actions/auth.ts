import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { createServerSupabase } from '@lib/supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ActionResult } from '@lib/actionResult';

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

/** A failure whose message is written for the admin to read. */
export class AdminActionError extends Error {}

/** Throws unless an admin is signed in. Call first in every mutating action. */
export async function requireAdminClient(): Promise<SupabaseClient> {
  const db = await createServerSupabase();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) throw new UnauthorizedError();

  const { data: isAdmin, error: roleError } = await db.rpc('is_admin');
  if (roleError) throw roleError;
  if (!isAdmin) throw new AdminActionError('This account can’t make changes.');
  return db;
}

interface DbMessages {
  /** Shown when a unique column clashes (Postgres 23505). */
  duplicate?: string;
  /** Shown when other rows still point at this one (Postgres 23503). */
  inUse?: string;
}

/** Checks the admin login, runs the write, and turns failures into readable messages. */
export async function adminAction<T>(
  run: (db: SupabaseClient) => Promise<T>,
  messages: DbMessages = {}
): Promise<ActionResult<T>> {
  try {
    const db = await requireAdminClient();
    return { ok: true, data: await run(db) };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: messageFor(error, messages) };
  }
}

function messageFor(error: unknown, messages: DbMessages): string | null {
  if (error instanceof UnauthorizedError) {
    return 'Your login has expired. Log in again in a new tab, then try again.';
  }
  if (error instanceof AdminActionError) return error.message;
  const code = (error as { code?: unknown } | null)?.code;
  if (code === '23505' && messages.duplicate) return messages.duplicate;
  if (code === '23503' && messages.inUse) return messages.inUse;
  console.error('Admin action failed:', error);
  return null;
}
