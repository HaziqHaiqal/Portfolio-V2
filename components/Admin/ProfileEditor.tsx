'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { m } from 'framer-motion';
import { toast } from 'sonner';
import { Briefcase, Loader2, Mail, MapPin, Save, User } from 'lucide-react';
import { SiGithub, SiLinkedin, SiWhatsapp } from 'react-icons/si';

import { createBrowserSupabase } from '@lib/supabase/browser';
import { upsertProfileAction } from '@app/admin/_actions/profile';
import { errorText, unwrap } from '@lib/actionResult';
import type { NullableWritable, Profile, ProfileStatus } from '@lib/supabase';
import UniversalUpload, {
  type UniversalUploadHandle,
} from '@components/Media/UniversalUpload';
import UniversalImage from '@components/Media/UniversalImage';
import { Button } from '@components/ui/button';
import { Input } from '@components/ui/input';
import { Textarea } from '@components/ui/textarea';
import { Badge } from '@components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@components/ui/select';
import {
  Field,
  FormGrid,
  FormSection,
  PageHeader,
  PageSkeleton,
} from '@components/Admin/shared';
import { rise } from '@constants/motion';
import { cn } from '@lib/utils';

interface ProfileData {
  id?: string;
  full_name: string;
  display_name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  github_url: string;
  linkedin_url: string;
  whatsapp_url: string;
  profile_image_url: string;
  years_coding: number;
  status: ProfileStatus;
  response_time: string;
}

const initialProfileData: ProfileData = {
  full_name: '',
  display_name: '',
  title: '',
  email: '',
  phone: '',
  location: '',
  bio: '',
  github_url: '',
  linkedin_url: '',
  whatsapp_url: '',
  profile_image_url: '',
  years_coding: 0,
  status: 'available',
  response_time: '',
};

function toProfileData(row: Profile): ProfileData {
  return {
    id: row.id,
    full_name: row.full_name || '',
    display_name: row.display_name || '',
    title: row.title || '',
    email: row.email || '',
    phone: row.phone || '',
    location: row.location || '',
    bio: row.bio || '',
    github_url: row.github_url || '',
    linkedin_url: row.linkedin_url || '',
    whatsapp_url: row.whatsapp_url || '',
    profile_image_url: row.profile_image_url || '',
    years_coding: row.years_coding ?? 0,
    status: row.status ?? 'available',
    response_time: row.response_time || '',
  };
}

function toProfilePatch(data: ProfileData): NullableWritable<Profile> {
  return { ...data, years_coding: data.years_coding || null };
}

const availability: Record<ProfileStatus, { label: string; style: string }> = {
  available: {
    label: 'Available',
    style: 'border-success/40 bg-success/10 text-success',
  },
  busy: {
    label: 'Busy',
    style: 'border-warning/40 bg-warning/10 text-warning',
  },
  unavailable: {
    label: 'Unavailable',
    style: 'border-border bg-muted text-muted-foreground',
  },
};

const prefixedFields = [
  {
    field: 'github_url',
    label: 'GitHub',
    icon: SiGithub,
    prefix: 'https://github.com/',
  },
  {
    field: 'linkedin_url',
    label: 'LinkedIn',
    icon: SiLinkedin,
    prefix: 'https://linkedin.com/in/',
  },
  {
    field: 'whatsapp_url',
    label: 'WhatsApp',
    icon: SiWhatsapp,
    prefix: 'https://wa.me/',
  },
] as const;

function FixedPrefixInput({
  id,
  icon: Icon,
  prefix,
  value,
  onChange,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  prefix: string;
  value: string;
  onChange: (nextFullValue: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const suffix = value.startsWith(prefix) ? value.slice(prefix.length) : value;

  return (
    <div
      className="flex h-9 w-full cursor-text items-center gap-1.5 rounded-md border border-input bg-transparent pl-3 pr-3 shadow-sm transition-colors focus-within:outline-none focus-within:ring-1 focus-within:ring-ring"
      onClick={() => inputRef.current?.focus()}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="shrink-0 select-none text-sm text-muted-foreground">
        {prefix}
      </span>
      <input
        ref={inputRef}
        id={id}
        value={suffix}
        onChange={(e) => {
          const typed = e.target.value;
          onChange(typed.startsWith('http') ? typed : prefix + typed);
        }}
        placeholder="username"
        className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
      />
    </div>
  );
}

export default function ProfileEditor() {
  const [profileData, setProfileData] =
    useState<ProfileData>(initialProfileData);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [committingUpload, setCommittingUpload] = useState(false);
  const profileImageUploadRef = useRef<UniversalUploadHandle>(null);

  const [savedSnapshot, setSavedSnapshot] = useState<string>(
    JSON.stringify(initialProfileData)
  );

  const supabase = useMemo(() => createBrowserSupabase(), []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('profile')
          .select('*')
          .single();
        if (!active) return;

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading profile:', error);
          toast.error('Could not load profile');
          return;
        }

        if (data) {
          const normalized = toProfileData(data as Profile);
          setProfileData(normalized);
          setSavedSnapshot(JSON.stringify(normalized));
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        toast.error('Could not load profile');
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [supabase]);

  const isDirty = JSON.stringify(profileData) !== savedSnapshot;

  const handleSave = async () => {
    let next = { ...profileData };

    try {
      if (profileImageUploadRef.current?.hasPending()) {
        setCommittingUpload(true);
        const result = await profileImageUploadRef.current.commitPending();
        if (!result.ok) {
          toast.error(`Profile image upload failed: ${result.error}`);
          return;
        }
        if (result.url) next = { ...next, profile_image_url: result.url };
      }

      setSaving(true);
      const data = unwrap(await upsertProfileAction(toProfilePatch(next)));
      const saved = toProfileData(data);
      setProfileData(saved);
      setSavedSnapshot(JSON.stringify(saved));
      toast.success('Profile saved');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error(errorText(error, 'Could not save profile'));
    } finally {
      setCommittingUpload(false);
      setSaving(false);
    }
  };

  const set = <K extends keyof ProfileData>(field: K, value: ProfileData[K]) =>
    setProfileData((prev) => ({ ...prev, [field]: value }));

  const busy = saving || committingUpload;

  if (loading) {
    return (
      <PageSkeleton>
        <div className="h-96 rounded-xl border border-border bg-card" />
      </PageSkeleton>
    );
  }

  return (
    <m.div {...rise} className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Profile"
        description="Your name, title, bio, and contact details."
        actions={
          <>
            {isDirty && (
              <span className="hidden items-center gap-1.5 text-xs text-warning sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                Unsaved changes
              </span>
            )}
            <Button size="sm" onClick={handleSave} disabled={busy || !isDirty}>
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {committingUpload ? 'Uploading...' : 'Save profile'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="admin-raised overflow-hidden rounded-xl border border-border bg-card">
            <div className="admin-grid relative flex flex-col items-center border-b border-border bg-surface-sunken/60 px-5 py-6 text-center">
              <div className="admin-raised relative h-20 w-20 overflow-hidden rounded-2xl border border-border bg-surface-raised">
                {profileData.profile_image_url ? (
                  <UniversalImage
                    src={profileData.profile_image_url}
                    alt={profileData.full_name || 'Profile'}
                    width={80}
                    height={80}
                    className="h-20 w-20 object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <User className="h-7 w-7 text-muted-foreground" />
                  </div>
                )}
              </div>
              <p className="admin-display mt-4 text-base font-semibold text-foreground">
                {profileData.full_name || 'Your name'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {profileData.title || 'Your professional title'}
              </p>
              <Badge
                variant="outline"
                className={cn(
                  'mt-3 font-normal',
                  availability[profileData.status].style
                )}
              >
                {availability[profileData.status].label}
              </Badge>
            </div>

            <dl className="divide-y divide-border/60 text-xs">
              <div className="flex items-center gap-2.5 px-5 py-3">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <dd className="truncate text-foreground">
                  {profileData.location || (
                    <span className="text-muted-foreground">No location</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center gap-2.5 px-5 py-3">
                <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <dd className="truncate text-foreground">
                  {profileData.email || (
                    <span className="text-muted-foreground">No email</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center gap-2.5 px-5 py-3">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <dd className="truncate text-foreground">
                  {profileData.years_coding ? (
                    `${profileData.years_coding} years experience`
                  ) : (
                    <span className="text-muted-foreground">
                      Experience not set
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </aside>

        <div className="admin-raised space-y-8 rounded-xl border border-border bg-card p-6">
          <FormSection
            title="Identity"
            description="Name, role and how to reach you."
          >
            <FormGrid>
              <Field label="Full name" htmlFor="full_name">
                <Input
                  id="full_name"
                  value={profileData.full_name}
                  onChange={(e) => set('full_name', e.target.value)}
                  placeholder="Ada Lovelace"
                />
              </Field>
              <Field label="Display name" htmlFor="display_name">
                <Input
                  id="display_name"
                  value={profileData.display_name}
                  onChange={(e) => set('display_name', e.target.value)}
                  placeholder="Ada"
                />
              </Field>
              <Field label="Professional title" htmlFor="title">
                <Input
                  id="title"
                  value={profileData.title}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="Full Stack Developer"
                />
              </Field>
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => set('email', e.target.value)}
                  placeholder="you@example.com"
                />
              </Field>
              <Field label="Phone" htmlFor="phone">
                <Input
                  id="phone"
                  value={profileData.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  placeholder="+60 12 345 6789"
                />
              </Field>
              <Field label="Location" htmlFor="location">
                <Input
                  id="location"
                  value={profileData.location}
                  onChange={(e) => set('location', e.target.value)}
                  placeholder="Kuala Lumpur, Malaysia"
                />
              </Field>
              <Field label="Years of experience" htmlFor="years_coding">
                <Input
                  id="years_coding"
                  type="number"
                  min={0}
                  value={profileData.years_coding}
                  onChange={(e) =>
                    set('years_coding', parseInt(e.target.value) || 0)
                  }
                />
              </Field>
            </FormGrid>
          </FormSection>

          <FormSection
            title="Narrative"
            description="A short introduction about you."
          >
            <Field
              label="Bio"
              htmlFor="bio"
              hint={`${profileData.bio.length} characters — keep it to a sentence or two.`}
            >
              <Textarea
                id="bio"
                value={profileData.bio}
                onChange={(e) => set('bio', e.target.value)}
                placeholder="One or two lines that introduce you."
                className="min-h-[90px] resize-y"
              />
            </Field>
          </FormSection>

          <FormSection
            title="Links"
            description="Where people can find your work."
          >
            <FormGrid>
              {prefixedFields.map(({ field, label, icon, prefix }) => (
                <Field key={field} label={label} htmlFor={field}>
                  <FixedPrefixInput
                    id={field}
                    icon={icon}
                    prefix={prefix}
                    value={profileData[field]}
                    onChange={(next) => set(field, next)}
                  />
                </Field>
              ))}
            </FormGrid>
          </FormSection>

          <FormSection title="Availability">
            <FormGrid>
              <Field label="Availability" htmlFor="status">
                <Select
                  value={profileData.status}
                  onValueChange={(v) => set('status', v as ProfileStatus)}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(availability).map(([value, { label }]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Response time" htmlFor="response_time">
                <Input
                  id="response_time"
                  value={profileData.response_time}
                  onChange={(e) => set('response_time', e.target.value)}
                  placeholder="Within a day"
                />
              </Field>
            </FormGrid>
          </FormSection>

          <FormSection title="Photo" description="Your profile picture.">
            <Field label="Profile image">
              <UniversalUpload
                ref={profileImageUploadRef}
                uploadType="profile_image"
                entityId={profileData.id ?? ''}
                value={profileData.profile_image_url}
                onChange={(url: string) => set('profile_image_url', url)}
                enableCrop={true}
                cropAspect={1}
              />
            </Field>
          </FormSection>
        </div>
      </div>
    </m.div>
  );
}
