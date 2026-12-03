'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import {
  createProject,
  upsertProject,
  deleteProject,
  reorderProjects,
  PORTFOLIO_TAG,
} from '@lib/data';
import type { NullableWritable, Project } from '@lib/supabase';
import { adminAction } from './auth';

function refresh() {
  revalidateTag(PORTFOLIO_TAG, 'max');
  revalidatePath('/admin/projects');
}

export async function createProjectAction(
  row: NullableWritable<Project> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await createProject(db, row);
    refresh();
    return result;
  });
}

export async function upsertProjectAction(
  row: NullableWritable<Project> & { id?: string }
) {
  return adminAction(async (db) => {
    const result = await upsertProject(db, row);
    refresh();
    return result;
  });
}

export async function reorderProjectsAction(ids: string[]) {
  return adminAction(async (db) => {
    await reorderProjects(db, ids);
    refresh();
  });
}

export async function deleteProjectAction(id: string) {
  return adminAction(async (db) => {
    await deleteProject(db, id);
    refresh();
  });
}
