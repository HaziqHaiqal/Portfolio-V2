import type {
  NullableWritable,
  Project,
  ProjectImage,
  ProjectImageRow,
} from '@lib/supabase';
import { removeStorageFiles, storagePath } from '@lib/storage';
import type { ProjectProps } from 'types/portfolio';
import type { DB } from './types';

export async function getProjects(db: DB): Promise<Project[]> {
  const { data, error } = await db
    .from('projects')
    .select('*')
    .eq('is_visible', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function getProjectImages(
  db: DB,
  projectIds: string[]
): Promise<Map<string, ProjectImage[]>> {
  if (projectIds.length === 0) return new Map();

  const { data, error } = await db
    .from('project_images')
    .select('id, project_id, url, alt, caption')
    .in('project_id', projectIds)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;

  const byProject = new Map<string, ProjectImage[]>();
  for (const row of (data ?? []) as ProjectImageRow[]) {
    const list = byProject.get(row.project_id) ?? [];
    list.push({
      id: row.id,
      url: row.url,
      alt: row.alt || 'Project image',
      caption: row.caption ?? undefined,
    });
    byProject.set(row.project_id, list);
  }
  return byProject;
}

export async function getProjectsWithImages(db: DB): Promise<ProjectProps[]> {
  const projects = await getProjects(db);
  const imagesByProject = await getProjectImages(
    db,
    projects.map((p) => p.id)
  );
  return projects.map((p) =>
    toProjectProps(p, imagesByProject.get(p.id) ?? [])
  );
}

export function toProjectProps(
  project: Project,
  images: ProjectImage[]
): ProjectProps {
  return {
    id: project.id,
    title: project.title,
    description: project.description,
    longDescription: project.long_description,
    tech: project.primary_tech || 'Web',
    year: String(project.year ?? ''),
    languages: project.tech_stack ?? [],
    category: project.category,
    projectUrl: project.project_url,
    demoUrl: project.demo_url,
    features: project.features,
    teamSize: project.team_size,
    duration: project.duration,
    images,
    thumbnail_url: project.thumbnail_url,
  };
}

export async function createProject(
  db: DB,
  row: NullableWritable<Project> & { id?: string }
): Promise<Project> {
  const { data: last, error: lastError } = await db
    .from('projects')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw lastError;

  const payload = {
    ...row,
    sort_order: (last?.sort_order ?? -1) + 1,
  };
  const { data, error } = await db
    .from('projects')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw error;

  // Newest work goes first: move the new project to the top of the order, so older
  // projects (and the art portfolio, kept last) stay below it without dragging.
  const { data: rest, error: restError } = await db
    .from('projects')
    .select('id')
    .neq('id', data.id)
    .order('sort_order', { ascending: true });
  if (restError) throw restError;
  await reorderProjects(db, [data.id, ...(rest ?? []).map((p) => p.id)]);

  return data as Project;
}

export async function reorderProjects(db: DB, ids: string[]): Promise<void> {
  const { error } = await db.rpc('reorder_projects', { ids });
  if (error) throw error;
}

export async function upsertProject(
  db: DB,
  row: NullableWritable<Project> & { id?: string }
): Promise<Project> {
  const { id, ...payload } = row;

  // update(), not upsert(): upsert() NOT NULL-checks every omitted column.
  const { data, error } = id
    ? await db
        .from('projects')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single()
    : await db.from('projects').insert(payload).select('*').single();

  if (error) throw error;
  return data as Project;
}

export async function deleteProject(db: DB, id: string): Promise<void> {
  const { data: project, error } = await db
    .from('projects')
    .select('thumbnail_url, project_images(storage_path)')
    .eq('id', id)
    .single();
  if (error) throw error;

  const { error: deleteError } = await db
    .from('projects')
    .delete()
    .eq('id', id);
  if (deleteError) throw deleteError;

  const images = (project.project_images ?? []) as {
    storage_path: string | null;
  }[];
  await removeStorageFiles(
    db,
    'project-images',
    images.map((image) => image.storage_path)
  );
  await removeStorageFiles(db, 'project-thumbnails', [
    storagePath(project.thumbnail_url, 'project-thumbnails'),
  ]);
}
