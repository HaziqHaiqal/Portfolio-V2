// Production builds strip the message from errors thrown in server actions,
// so admin actions return failures as values and the client rethrows them.
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: string | null };

export class ActionError extends Error {}

export function unwrap<T>(result: ActionResult<T>): T {
  if (result.ok) return result.data;
  throw new ActionError(result.error ?? '');
}

export function errorText(error: unknown, fallback: string) {
  return error instanceof ActionError && error.message
    ? error.message
    : fallback;
}
