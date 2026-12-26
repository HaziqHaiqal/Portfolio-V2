'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { toast } from 'sonner';
import {
  History,
  Laptop,
  LogOut,
  MapPin,
  MonitorSmartphone,
  Smartphone,
  Tablet,
  type LucideIcon,
} from 'lucide-react';

import { createBrowserSupabase } from '@lib/supabase/browser';
import { listDevices, type Device, type OlderLogins } from '@lib/devices';
import {
  removeDeviceAction,
  removeOlderLoginsAction,
  removeOtherDevicesAction,
} from '@app/admin/_actions/devices';
import { errorText, unwrap, type ActionResult } from '@lib/actionResult';
import { pluralize, relativeTime } from '@lib/format';
import { rise } from '@constants/motion';
import { Badge } from '@components/ui/badge';
import { Button } from '@components/ui/button';
import {
  ConfirmDialog,
  EmptyState,
  ListSkeleton,
  PageHeader,
  useConfirm,
} from '@components/Admin/shared';
import { noteThisDevice } from '@components/Admin/DeviceKeeper';
import { cn } from '@lib/utils';

interface Loaded {
  devices: Device[];
  older: OlderLogins | null;
}

const CONFIRM = {
  others: {
    title: 'Remove every other device?',
    description:
      'Each one is logged out and needs the password to get back in. This device stays logged in.',
  },
  older: {
    title: 'Remove the older logins?',
    description:
      'Each one is logged out and needs the password to get back in. This device stays logged in.',
  },
};

function iconFor(name: string): LucideIcon {
  if (/iPhone|phone/.test(name)) return Smartphone;
  if (/iPad|tablet/.test(name)) return Tablet;
  return Laptop;
}

function Row({
  icon: Icon,
  title,
  active,
  details,
  action,
}: {
  icon: LucideIcon;
  title: ReactNode;
  active: boolean;
  details: ReactNode;
  action: ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 px-4 py-4 sm:px-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
        <Icon
          className={cn(
            'h-4 w-4',
            active ? 'text-primary' : 'text-muted-foreground'
          )}
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {details}
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  );
}

export default function DevicesManager() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm<keyof typeof CONFIRM>();

  useEffect(() => {
    let active = true;
    noteThisDevice()
      .then(() => listDevices(createBrowserSupabase()))
      .then((result) => {
        if (!active) return;
        setLoaded(result);
        setFailed(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Error loading devices:', error);
        setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const run = async (action: Promise<ActionResult<void>>, done: string) => {
    setBusy(true);
    try {
      unwrap(await action);
      toast.success(done);
    } catch (error) {
      console.error('Error removing a device:', error);
      toast.error(errorText(error, 'Could not remove it. Please try again.'));
    } finally {
      setBusy(false);
      setReloadKey((key) => key + 1);
    }
  };

  const others = loaded?.devices.filter((device) => !device.here) ?? [];
  const older = loaded?.older ?? null;
  const target = confirm.target ?? 'others';

  return (
    <m.div {...rise} className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Devices"
        description="Every phone and computer that has logged in to this admin. Removing one logs it out, and it needs the password to get back in."
        actions={
          others.length + (older ? 1 : 0) > 1 && (
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => confirm.ask('others')}
            >
              <LogOut className="h-3.5 w-3.5" />
              Remove all others
            </Button>
          )
        }
      />

      {failed ? (
        <EmptyState
          icon={MonitorSmartphone}
          title="Your devices didn’t load"
          action={
            <Button size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        />
      ) : !loaded ? (
        <ListSkeleton count={3} />
      ) : (
        <ul className="admin-raised divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {loaded.devices.map((device) => (
            <Row
              key={device.id}
              icon={iconFor(device.name)}
              active={device.signedIn}
              title={
                <>
                  {device.name}
                  {device.browser && (
                    <span className="font-normal text-muted-foreground">
                      {' '}
                      · {device.browser}
                    </span>
                  )}
                </>
              }
              details={
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        device.signedIn ? 'bg-success' : 'bg-input'
                      )}
                    />
                    {device.here
                      ? 'Logged in now'
                      : `${device.signedIn ? 'Logged in' : 'Logged out'}, last used ${relativeTime(device.lastSeen)}`}
                  </span>
                  {device.place && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {device.place}
                    </span>
                  )}
                </>
              }
              action={
                device.here ? (
                  <Badge
                    variant="outline"
                    className="border-success/40 bg-success/10 font-normal text-success"
                  >
                    This device
                  </Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={`Remove ${device.name} ${device.browser}`.trim()}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() =>
                      run(
                        removeDeviceAction(device.id),
                        `${device.name} removed`
                      )
                    }
                  >
                    Remove
                  </Button>
                )
              }
            />
          ))}

          {older && (
            <Row
              icon={History}
              active
              title={pluralize(older.count, 'older login')}
              details={
                <span>
                  From before this page existed
                  {older.names.length > 0 &&
                    `, on ${new Intl.ListFormat('en').format(older.names)}`}
                  . Last used {relativeTime(older.lastSeen)}.
                </span>
              }
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  aria-label="Remove the older logins"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => confirm.ask('older')}
                >
                  Remove
                </Button>
              }
            />
          )}
        </ul>
      )}

      <ConfirmDialog
        open={confirm.open}
        onOpenChange={(open) => !open && confirm.dismiss()}
        title={CONFIRM[target].title}
        description={CONFIRM[target].description}
        confirmLabel="Remove"
        loading={confirm.loading}
        onConfirm={() =>
          confirm.run((which) =>
            which === 'others'
              ? run(
                  removeOtherDevicesAction(),
                  'Every other device was removed'
                )
              : run(removeOlderLoginsAction(), 'Older logins removed')
          )
        }
      />
    </m.div>
  );
}
