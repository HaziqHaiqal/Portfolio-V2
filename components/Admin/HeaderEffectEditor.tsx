'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { m } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

import { createBrowserSupabase } from '@lib/supabase/browser';
import { updateSiteSettingsAction } from '@app/admin/_actions/siteSettings';
import { errorText, unwrap } from '@lib/actionResult';
import type { SiteSettings } from '@lib/supabase';
import {
  isHeaderEffect,
  occasionOn,
  OCCASIONS,
  upcomingRuns,
  type HeaderEffect,
} from '@constants/occasions';
import { themeClasses } from '@constants/theme';
import { rise } from '@constants/motion';
import { useMotionAllowed } from '@hooks/useCommon';
import GridBackground from '@components/Layout/GridBackground';
import { Button } from '@components/ui/button';
import { Switch } from '@components/ui/switch';
import {
  FormSection,
  PageHeader,
  PageSkeleton,
  ToggleRow,
} from '@components/Admin/shared';
import { cn } from '@lib/utils';

const OccasionCanvas = dynamic(
  () => import('@components/Layout/OccasionCanvas'),
  { ssr: false }
);

const DEFAULTS: SiteSettings = {
  header_effect_enabled: true,
  header_effect: 'auto',
};

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kuala_Lumpur',
});

const labelOf = (id: string | null) =>
  OCCASIONS.find((occasion) => occasion.id === id)?.label ?? null;

function ThemeTile({
  value,
  label,
  note,
  checked,
  onPick,
}: {
  value: HeaderEffect;
  label: string;
  note: string;
  checked: boolean;
  onPick: (value: HeaderEffect) => void;
}) {
  return (
    <label
      className={cn(
        'relative cursor-pointer rounded-lg border bg-surface-raised/60 px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-ring',
        checked
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-input'
      )}
    >
      <input
        type="radio"
        name="festive-theme"
        value={value}
        checked={checked}
        onChange={() => onPick(value)}
        className="sr-only"
      />
      <span className="block text-sm font-medium text-foreground">{label}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span>
    </label>
  );
}

export default function HeaderEffectEditor() {
  const [settings, setSettings] = useState(DEFAULTS);
  const [saved, setSaved] = useState(DEFAULTS);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  );
  const [saving, setSaving] = useState(false);
  const [now] = useState(() => new Date());
  const motionAllowed = useMotionAllowed();
  const supabase = useMemo(() => createBrowserSupabase(), []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('header_effect_enabled, header_effect')
        .single();
      if (!active) return;
      if (error) {
        console.error('Error loading site settings:', error);
        toast.error('Could not load the festive settings');
        setStatus('failed');
        return;
      }
      const loaded: SiteSettings = {
        header_effect_enabled: data.header_effect_enabled,
        header_effect: isHeaderEffect(data.header_effect)
          ? data.header_effect
          : 'auto',
      };
      setSettings(loaded);
      setSaved(loaded);
      setStatus('ready');
    };
    load();
    return () => {
      active = false;
    };
  }, [supabase]);

  const today = occasionOn(now);
  const notes = useMemo(() => {
    const runs = upcomingRuns(now);
    return OCCASIONS.map(({ id }) => {
      const run = runs[id];
      if (!run) return 'No date yet';
      return run.start.getTime() === now.getTime()
        ? `On now, until ${dayFormat.format(run.end)}`
        : dayFormat.formatRange(run.start, run.end);
    });
  }, [now]);

  const isDirty =
    settings.header_effect_enabled !== saved.header_effect_enabled ||
    settings.header_effect !== saved.header_effect;

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = unwrap(await updateSiteSettingsAction(settings));
      setSettings(result);
      setSaved(result);
      toast.success('Festive settings saved');
    } catch (error) {
      console.error('Error saving festive settings:', error);
      toast.error(errorText(error, 'Could not save the festive settings'));
    } finally {
      setSaving(false);
    }
  };

  const pick = (header_effect: HeaderEffect) =>
    setSettings((current) => ({ ...current, header_effect }));

  if (status === 'loading') {
    return (
      <PageSkeleton>
        <div className="h-96 rounded-xl border border-border bg-card" />
      </PageSkeleton>
    );
  }

  const { header_effect_enabled: enabled, header_effect: effect } = settings;
  const shown = effect === 'auto' ? today : effect;
  const message = !enabled
    ? 'The theme is off'
    : !shown
      ? 'No occasion today, so the header stays plain'
      : !motionAllowed
        ? 'Your device is set to reduce motion, so the theme is hidden for you'
        : null;

  return (
    <m.div {...rise} className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Festive"
        description="Snow, fireworks and other festive touches around the header of your site."
        actions={
          <>
            {isDirty && (
              <span className="hidden items-center gap-1.5 text-xs text-warning sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                Unsaved changes
              </span>
            )}
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving || !isDirty || status === 'failed'}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save
            </Button>
          </>
        }
      />

      <div className="admin-raised space-y-7 rounded-xl border border-border bg-card p-5 sm:p-6">
        <ToggleRow
          label="Show on the site"
          description="Turn it off to keep the header plain on every page."
          control={
            <Switch
              aria-label="Show the festive theme on the site"
              checked={enabled}
              onCheckedChange={(header_effect_enabled) =>
                setSettings((current) => ({
                  ...current,
                  header_effect_enabled,
                }))
              }
            />
          }
        />

        <div
          className={cn(
            'relative isolate h-56 overflow-hidden rounded-lg border border-border',
            themeClasses.bg.primary
          )}
        >
          <GridBackground />
          {!message && shown && <OccasionCanvas occasion={shown} preview />}
          <div
            data-nav-bar
            aria-hidden="true"
            className={cn(
              'absolute left-1/2 top-6 flex -translate-x-1/2 items-center gap-6 whitespace-nowrap rounded-full border px-6 py-4 text-sm font-medium shadow-2xl backdrop-blur-xl',
              themeClasses.navbar,
              themeClasses.text.secondary
            )}
          >
            <span className={cn('font-bold', themeClasses.text.primary)}>
              Haziq<span className="text-green-600">.</span>
            </span>
            <span className="hidden sm:inline">About</span>
            <span className="hidden sm:inline">Projects</span>
            <span>Services</span>
            <span>Contact</span>
          </div>
          {message && (
            <p
              className={cn(
                'absolute inset-x-4 bottom-12 text-center text-sm',
                themeClasses.text.muted
              )}
            >
              {message}
            </p>
          )}
        </div>

        <FormSection
          title="Theme"
          description="Automatic changes with the calendar. Any other theme stays on until you change it."
        >
          <div
            role="radiogroup"
            aria-label="Theme"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <ThemeTile
              value="auto"
              label="Automatic"
              note={today ? `Today: ${labelOf(today)}` : 'Today: no occasion'}
              checked={effect === 'auto'}
              onPick={pick}
            />
            {OCCASIONS.map((occasion, index) => (
              <ThemeTile
                key={occasion.id}
                value={occasion.id}
                label={occasion.label}
                note={notes[index]}
                checked={effect === occasion.id}
                onPick={pick}
              />
            ))}
          </div>
        </FormSection>
      </div>
    </m.div>
  );
}
