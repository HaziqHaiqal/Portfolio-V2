'use server';

import { adminAction, AdminActionError } from './auth';

export async function removeDeviceAction(id: string) {
  return adminAction(async (db) => {
    const { data, error } = await db.rpc('remove_device', { device: id });
    if (error) throw error;
    if (!data) throw new AdminActionError('That device is already gone.');
  });
}

export async function removeOlderLoginsAction() {
  return adminAction(async (db) => {
    const { error } = await db.rpc('remove_older_logins');
    if (error) throw error;
  });
}

export async function removeOtherDevicesAction() {
  return adminAction(async (db) => {
    const { error } = await db.rpc('remove_other_devices');
    if (error) throw error;
  });
}
