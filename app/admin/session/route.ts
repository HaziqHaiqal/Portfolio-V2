import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { createServerSupabase } from '@lib/supabase/server';
import {
  DEVICE_COOKIE,
  describeDevice,
  describePlace,
  deviceCookieOptions,
  noteDevice,
} from '@lib/devices';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const headers = { 'Cache-Control': 'no-store' };

// A route, not a server action: setting a cookie in an action re-renders the page.
export async function POST(request: NextRequest) {
  const jar = await cookies();
  const saved = jar.get(DEVICE_COOKIE)?.value ?? '';
  const id = UUID.test(saved) ? saved : crypto.randomUUID();
  const db = await createServerSupabase();

  const stillIn = await noteDevice(db, id, {
    ...describeDevice(
      request.headers.get('user-agent') ?? '',
      Number(request.headers.get('x-touch-points'))
    ),
    place: describePlace(request.headers),
  });
  if (!stillIn) {
    await db.auth.signOut({ scope: 'local' });
    return new Response(null, { status: 401, headers });
  }

  jar.set(DEVICE_COOKIE, id, deviceCookieOptions);
  return new Response(null, { status: 204, headers });
}
