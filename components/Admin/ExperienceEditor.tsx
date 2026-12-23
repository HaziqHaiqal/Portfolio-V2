'use client';

import { useState, useMemo } from 'react';
import { m } from 'framer-motion';
import { isEmpty } from 'lodash';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Briefcase,
  Building2,
  Calendar,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
} from 'lucide-react';

import {
  upsertExperienceAction,
  deleteExperienceAction,
} from '@app/admin/_actions/experience';
import CompanySelector from '@components/Admin/CompanySelector';
import UniversalImage from '@components/Media/UniversalImage';
import { Company } from '@lib/supabase';
import { Button } from '@components/ui/button';
import { Input } from '@components/ui/input';
import { Switch } from '@components/ui/switch';
import { Badge } from '@components/ui/badge';
import { Textarea } from '@components/ui/textarea';
import {
  BulletList,
  ConfirmDialog,
  EditDeleteActions,
  EditorPanel,
  EmptyState,
  Field,
  FormActions,
  FormGrid,
  FormSection,
  IconAction,
  ListSkeleton,
  MediaTile,
  PageHeader,
  SearchInput,
  TagInput,
  ToggleRow,
  Toolbar,
  useAdminList,
} from '@components/Admin/shared';
import { listContainer, listItem } from '@constants/motion';
import { pluralize } from '@lib/format';
import { cn } from '@lib/utils';

interface ExperienceData {
  id?: string;
  company_id: string;
  position: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  responsibilities: string[];
  projects: string[];
  technologies: string[];
  is_visible: boolean;
  companies?: Company;
}

const initialExperienceData: ExperienceData = {
  company_id: '',
  position: '',
  start_date: '',
  end_date: '',
  is_current: false,
  description: '',
  responsibilities: [],
  projects: [],
  technologies: [],
  is_visible: true,
};

const formatDate = (value?: string) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const formatDateRange = (
  startDate: string,
  endDate: string,
  isCurrent: boolean
) => {
  const start = formatDate(startDate);
  const end = isCurrent ? 'Present' : formatDate(endDate);
  if (start && end) return `${start} — ${end}`;
  if (start) return `${start} — ${isCurrent ? 'Present' : 'N/A'}`;
  return 'Dates not set';
};

async function loadExperiences(db: SupabaseClient): Promise<ExperienceData[]> {
  const { data, error } = await db
    .from('experience')
    .select('*, companies(*)')
    .order('is_current', { ascending: false })
    .order('start_date', { ascending: false });
  if (error) throw error;

  return (data || []).map((experience) => ({
    id: experience.id,
    company_id: experience.company_id || '',
    position: experience.position || '',
    start_date: experience.start_date || '',
    end_date: experience.end_date || '',
    description: experience.description || '',
    responsibilities: Array.isArray(experience.responsibilities)
      ? experience.responsibilities
      : [],
    projects: Array.isArray(experience.projects) ? experience.projects : [],
    technologies: Array.isArray(experience.technologies)
      ? experience.technologies
      : [],
    is_current: Boolean(experience.is_current),
    is_visible: experience.is_visible !== false,
    companies: experience.companies || undefined,
  }));
}

const prepareDbData = (data: ExperienceData, forUpdate = false) => {
  const clean = (val?: string | null) => (isEmpty(val?.trim()) ? null : val);

  const dbData = {
    company_id: data.company_id,
    position: data.position,
    start_date: data.start_date,
    end_date: data.is_current ? null : clean(data.end_date),
    is_current: data.is_current,
    description: clean(data.description),
    responsibilities: data.responsibilities,
    projects: data.projects,
    technologies: data.technologies,
    is_visible: data.is_visible,
    ...(forUpdate && { updated_at: new Date().toISOString() }),
  };

  return forUpdate
    ? dbData
    : Object.fromEntries(Object.entries(dbData).filter(([, v]) => v !== null));
};

export default function ExperienceEditor() {
  const {
    items: experiences,
    loading,
    query,
    setQuery,
    editing,
    formOpen,
    openCreate,
    openEdit,
    closeForm,
    saving,
    save,
    remove,
    update,
    confirmDelete,
  } = useAdminList({ name: 'experience', load: loadExperiences });

  const handleDelete = (experience: ExperienceData) =>
    remove(() => deleteExperienceAction(experience.id!), {
      success: 'Role deleted',
      failure: 'Could not delete role',
    });

  const handleSave = (experienceData: ExperienceData) => {
    const id = editing?.id;
    const dbData = prepareDbData(experienceData, !!id);
    return save(() => upsertExperienceAction(id ? { ...dbData, id } : dbData), {
      success: id ? 'Role updated' : 'Role created',
      failure: 'Could not save role',
    });
  };

  const toggleVisible = (experience: ExperienceData) => {
    const is_visible = !experience.is_visible;
    return update(
      experience,
      { is_visible },
      () => upsertExperienceAction({ id: experience.id, is_visible }),
      'Could not update role'
    );
  };

  const filteredExperiences = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return experiences;
    return experiences.filter(
      (experience) =>
        (experience.companies?.name || '').toLowerCase().includes(needle) ||
        experience.position.toLowerCase().includes(needle)
    );
  }, [experiences, query]);

  type ExperienceGroup = {
    company: string;
    logo?: string;
    roles: ExperienceData[];
    totalYears: number;
  };

  const groupedExperiences = useMemo<ExperienceGroup[]>(() => {
    const grouped = filteredExperiences.reduce<
      Record<string, ExperienceData[]>
    >((acc, item) => {
      const key = item.companies?.name?.trim() || 'Untitled Company';
      (acc[key] ??= []).push(item);
      return acc;
    }, {});

    const msInYear = 1000 * 60 * 60 * 24 * 365;

    return Object.entries(grouped)
      .map(([company, roles]) => {
        const sortedRoles = [...roles].sort((a, b) => {
          const aDate = new Date(a.start_date || a.end_date || '').getTime();
          const bDate = new Date(b.start_date || b.end_date || '').getTime();
          return bDate - aDate;
        });

        const totalYears = sortedRoles.reduce((sum, role) => {
          if (!role.start_date) return sum;
          const start = new Date(role.start_date);
          const end =
            role.is_current || !role.end_date
              ? new Date()
              : new Date(role.end_date);
          if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return sum;
          }
          return (
            sum + Math.max(0, (end.getTime() - start.getTime()) / msInYear)
          );
        }, 0);

        const primary = sortedRoles[0];
        return {
          company,
          logo:
            primary?.companies?.logo_url ||
            sortedRoles.find((role) => role.companies?.logo_url)?.companies
              ?.logo_url,
          roles: sortedRoles,
          totalYears,
        };
      })
      .sort((a, b) => {
        const dateA = new Date(
          a.roles[0].start_date || a.roles[0].end_date || ''
        ).getTime();
        const dateB = new Date(
          b.roles[0].start_date || b.roles[0].end_date || ''
        ).getTime();
        return dateB - dateA;
      });
  }, [filteredExperiences]);

  if (formOpen) {
    return (
      <ExperienceForm
        experience={editing || initialExperienceData}
        onSave={handleSave}
        onCancel={closeForm}
        saving={saving}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career"
        title="Experience"
        description="The roles you've held throughout your career."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New role
          </Button>
        }
      />

      <Toolbar
        meta={
          loading
            ? undefined
            : `${pluralize(filteredExperiences.length, 'role')} across ${pluralize(
                groupedExperiences.length,
                'company',
                'companies'
              )}`
        }
      >
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by company or position..."
          className="sm:max-w-sm"
        />
      </Toolbar>

      {loading ? (
        <ListSkeleton count={3} />
      ) : groupedExperiences.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={query.trim() ? 'No matching roles' : 'No experience yet'}
          description={
            query.trim()
              ? 'Try a different company or position.'
              : 'Add your first role to start building the career timeline.'
          }
          action={
            query.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                Clear search
              </Button>
            ) : (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New role
              </Button>
            )
          }
        />
      ) : (
        <m.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="space-y-4"
        >
          {groupedExperiences.map((group) => (
            <m.section
              key={group.company}
              variants={listItem}
              className="admin-raised overflow-hidden rounded-xl border border-border bg-card"
            >
              <header className="flex items-center gap-3 border-b border-border bg-surface-sunken/40 px-5 py-4">
                <MediaTile className="h-11 w-11">
                  {group.logo ? (
                    <UniversalImage
                      src={group.logo}
                      alt={group.company}
                      width={44}
                      height={44}
                      className="h-11 w-11 object-cover"
                    />
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                </MediaTile>
                <div className="min-w-0 flex-1">
                  <h2 className="admin-display truncate text-base font-semibold text-foreground">
                    {group.company}
                  </h2>
                </div>
                <div className="shrink-0 text-right">
                  <p className="admin-display text-sm font-medium tabular-nums text-foreground">
                    {group.totalYears > 0
                      ? `${group.totalYears.toFixed(1)} yrs`
                      : '—'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {pluralize(group.roles.length, 'role')}
                  </p>
                </div>
              </header>

              <ol className="relative px-5 py-4">
                <span
                  aria-hidden
                  className="absolute bottom-8 left-[26px] top-8 w-px bg-border"
                />
                {group.roles.map((role) => (
                  <li key={role.id} className="relative flex gap-4 py-3">
                    <span
                      aria-hidden
                      className={cn(
                        'relative z-10 mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-card',
                        role.is_current
                          ? 'bg-copper shadow-[0_0_8px_hsl(var(--brand-copper))]'
                          : 'bg-border'
                      )}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="admin-display text-sm font-medium text-foreground">
                              {role.position}
                            </h3>
                            {role.is_current && (
                              <Badge
                                variant="outline"
                                className="border-copper/40 bg-copper/10 px-1.5 py-0 text-[10px] font-normal text-copper"
                              >
                                Current
                              </Badge>
                            )}
                            {!role.is_visible && (
                              <Badge
                                variant="outline"
                                className="gap-1 px-1.5 py-0 text-[10px] font-normal text-muted-foreground"
                              >
                                <EyeOff className="h-3 w-3" />
                                Hidden
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3 w-3" />
                              {formatDateRange(
                                role.start_date,
                                role.end_date,
                                role.is_current
                              )}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <EditDeleteActions
                            onEdit={() => openEdit(role)}
                            onDelete={() => confirmDelete.ask(role)}
                            extra={
                              <IconAction
                                label={
                                  role.is_visible
                                    ? 'Hide from portfolio'
                                    : 'Show on portfolio'
                                }
                                onClick={() => toggleVisible(role)}
                              >
                                {role.is_visible ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" />
                                )}
                              </IconAction>
                            }
                          />
                        </div>
                      </div>

                      {role.description && (
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          {role.description}
                        </p>
                      )}

                      {role.technologies.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {role.technologies.map((tech, i) => (
                            <Badge
                              key={`${tech}-${i}`}
                              variant="secondary"
                              className="px-2 py-0 text-[11px] font-normal"
                            >
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {role.projects.length > 0 && (
                        <div className="mt-3">
                          <p className="admin-eyebrow mb-1.5">Projects</p>
                          <div className="flex flex-wrap gap-1.5">
                            {role.projects.map((project, i) => (
                              <Badge
                                key={`${project}-${i}`}
                                variant="outline"
                                className="px-2 py-0 text-[11px] font-normal"
                              >
                                {project}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {role.responsibilities.length > 0 && (
                        <div className="mt-3">
                          <p className="admin-eyebrow mb-1.5">
                            Responsibilities
                          </p>
                          <ul className="space-y-1">
                            {role.responsibilities.map((item, i) => (
                              <li
                                key={i}
                                className="flex gap-2 text-xs leading-relaxed text-muted-foreground"
                              >
                                <span
                                  aria-hidden
                                  className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary"
                                />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </m.section>
          ))}
        </m.div>
      )}

      <ConfirmDialog
        open={confirmDelete.open}
        onOpenChange={(open) => !open && confirmDelete.dismiss()}
        loading={confirmDelete.loading}
        title="Delete role?"
        description={
          confirmDelete.target
            ? `"${confirmDelete.target.position}" at ${
                confirmDelete.target.companies?.name ?? 'this company'
              } will be removed. This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        onConfirm={() => confirmDelete.run(handleDelete)}
      />
    </div>
  );
}

interface ExperienceFormProps {
  experience: ExperienceData;
  onSave: (experience: ExperienceData) => void;
  onCancel: () => void;
  saving: boolean;
}

function ExperienceForm({
  experience,
  onSave,
  onCancel,
  saving,
}: ExperienceFormProps) {
  const [formData, setFormData] = useState<ExperienceData>(() => ({
    ...experience,
    company_id: experience.company_id || experience.companies?.id || '',
    position: experience.position || '',
    start_date: experience.start_date || '',
    end_date: experience.end_date || '',
    description: experience.description || '',
    responsibilities: Array.isArray(experience.responsibilities)
      ? experience.responsibilities
      : [],
    projects: Array.isArray(experience.projects) ? experience.projects : [],
    technologies: Array.isArray(experience.technologies)
      ? experience.technologies
      : [],
    is_current: Boolean(experience.is_current),
    is_visible: experience.is_visible !== false,
  }));

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(
    experience.companies || null
  );

  const set = <K extends keyof ExperienceData>(
    field: K,
    value: ExperienceData[K]
  ) => setFormData((prev) => ({ ...prev, [field]: value }));

  const handleCompanyChange = (company: Company | null) => {
    setSelectedCompany(company);
    setFormData((prev) => ({
      ...prev,
      company_id: company?.id || '',
      companies: company || undefined,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const canSubmit =
    !!selectedCompany && !!formData.position && !!formData.start_date;

  return (
    <form onSubmit={handleSubmit}>
      <EditorPanel
        eyebrow={experience.id ? 'Editing role' : 'New role'}
        title={experience.id ? experience.position || 'Edit role' : 'New role'}
        description="One entry per position. Promotions at the same company become separate roles."
        onBack={onCancel}
        backLabel="Experience"
        footer={
          <FormActions>
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving || !canSubmit}>
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {experience.id ? 'Save changes' : 'Create role'}
            </Button>
          </FormActions>
        }
      >
        <FormSection title="Position">
          <CompanySelector
            value={selectedCompany}
            onChange={handleCompanyChange}
          />

          <Field label="Job title" htmlFor="position" required>
            <Input
              id="position"
              value={formData.position}
              onChange={(e) => set('position', e.target.value)}
              placeholder="Senior Full Stack Developer"
              required
            />
          </Field>
        </FormSection>

        <FormSection title="Dates">
          <FormGrid>
            <Field label="Start date" htmlFor="start_date" required>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => set('start_date', e.target.value)}
                required
              />
            </Field>
            <Field
              label="End date"
              htmlFor="end_date"
              hint={
                formData.is_current
                  ? 'Disabled — this is your current role.'
                  : undefined
              }
            >
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => set('end_date', e.target.value)}
                disabled={formData.is_current}
                className="disabled:cursor-not-allowed disabled:opacity-50"
              />
            </Field>
          </FormGrid>

          <ToggleRow
            label="I currently work here"
            description="Marks the role as ongoing and clears the end date."
            control={
              <Switch
                checked={formData.is_current}
                onCheckedChange={(checked) => {
                  set('is_current', checked);
                  if (checked) set('end_date', '');
                }}
              />
            }
          />
        </FormSection>

        <FormSection
          title="Summary"
          description="A short overview of the role, shown under the job title."
        >
          <Textarea
            value={formData.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="What the role covered and who you worked with."
            className="min-h-[100px] resize-y"
          />
        </FormSection>

        <FormSection
          title="Projects"
          description="Products or features you worked on. Press Enter to add."
        >
          <TagInput
            value={formData.projects}
            onChange={(next) => set('projects', next)}
            placeholder="Overseas Transfer, Tabung Haji..."
          />
        </FormSection>

        <FormSection title="Tech stack" description="Press Enter to add.">
          <TagInput
            value={formData.technologies}
            onChange={(next) => set('technologies', next)}
            placeholder="React, Node.js, PostgreSQL..."
          />
        </FormSection>

        <FormSection title="Responsibilities">
          <BulletList
            value={formData.responsibilities}
            onChange={(next) => set('responsibilities', next)}
            placeholder="Led a team of five engineers..."
          />
        </FormSection>

        <FormSection title="Visibility">
          <ToggleRow
            label="Show on portfolio"
            description="Turn off to keep this role in admin only."
            control={
              <Switch
                checked={formData.is_visible}
                onCheckedChange={(checked) => set('is_visible', checked)}
              />
            }
          />
        </FormSection>
      </EditorPanel>
    </form>
  );
}
