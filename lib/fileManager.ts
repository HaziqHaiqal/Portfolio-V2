import { createBrowserSupabase } from '@lib/supabase/browser';
import { removeStorageFiles, storagePath } from '@lib/storage';

export interface UploadedFile {
  id: string;
  url: string;
  alt: string;
  caption?: string;
}

export interface UploadConfig {
  bucket: string;
  path: string;
  maxSize: number;
  allowedTypes: string[];
  /** The column a single-file upload is saved to. The project gallery has none. */
  target?: { table: string; column: string };
}

export interface UploadResult {
  success: boolean;
  data?: UploadedFile;
  error?: string;
}

export interface DeleteResult {
  success: boolean;
  error?: string;
}

const IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
const MB = 1024 * 1024;

export const UPLOAD_CONFIGS = {
  profile_image: {
    bucket: 'profile-images',
    path: 'avatars',
    maxSize: 5 * MB,
    allowedTypes: [...IMAGES, 'image/gif'],
    target: { table: 'profile', column: 'profile_image_url' },
  },
  project_thumbnail: {
    bucket: 'project-thumbnails',
    path: 'thumbnails',
    maxSize: 5 * MB,
    allowedTypes: IMAGES,
    target: { table: 'projects', column: 'thumbnail_url' },
  },
  project_image: {
    bucket: 'project-images',
    path: '',
    maxSize: 5 * MB,
    allowedTypes: [...IMAGES, 'image/gif'],
  },
  company_logo: {
    bucket: 'profile-images',
    path: 'company-logos',
    maxSize: 2 * MB,
    allowedTypes: [...IMAGES, 'image/svg+xml'],
    target: { table: 'companies', column: 'logo_url' },
  },
  template_preview: {
    bucket: 'project-thumbnails',
    path: 'templates',
    maxSize: 5 * MB,
    allowedTypes: IMAGES,
    target: { table: 'website_templates', column: 'preview_image_url' },
  },
} satisfies Record<string, UploadConfig>;

export type UploadType = keyof typeof UPLOAD_CONFIGS;

export function validateFile(
  file: File,
  config: UploadConfig
): { valid: boolean; error?: string } {
  if (file.size > config.maxSize) {
    const maxSizeMB = Math.round(config.maxSize / MB);
    return { valid: false, error: `File must be less than ${maxSizeMB}MB` };
  }

  if (!config.allowedTypes.includes(file.type)) {
    const typeNames = config.allowedTypes
      .map((type) => type.replace('image/', '').toUpperCase())
      .join(', ');
    return { valid: false, error: `Only ${typeNames} files are allowed` };
  }

  return { valid: true };
}

const defaultAlt = (file: File) =>
  file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

/**
 * Stores the file, then saves it: gallery images get a project_images row,
 * single-file uploads write their URL straight to the owning row.
 */
export async function uploadFile(
  file: File,
  uploadType: UploadType,
  entityId: string,
  altText?: string,
  caption?: string
): Promise<UploadResult> {
  try {
    const supabase = createBrowserSupabase();
    const config: UploadConfig = UPLOAD_CONFIGS[uploadType];

    const validation = validateFile(file, config);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const fileExt = file.name.split('.').pop();
    const random = Math.random().toString(36).substring(2);
    const fileName = `${config.path ? config.path + '/' : ''}${Date.now()}-${random}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(config.bucket)
      .upload(fileName, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      return { success: false, error: `Upload failed: ${uploadError.message}` };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(config.bucket).getPublicUrl(fileName);
    const alt = altText || defaultAlt(file);

    if (!config.target) {
      const { count } = await supabase
        .from('project_images')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', entityId);

      const { data, error } = await supabase
        .from('project_images')
        .insert({
          project_id: entityId,
          url: publicUrl,
          storage_path: fileName,
          alt,
          caption: caption || null,
          sort_order: count ?? 0,
        })
        .select('id')
        .single();

      if (error) {
        await supabase.storage.from(config.bucket).remove([fileName]);
        return { success: false, error: `Database error: ${error.message}` };
      }
      return {
        success: true,
        data: { id: data.id, url: publicUrl, alt, caption },
      };
    }

    const { error } = await supabase
      .from(config.target.table)
      .update({ [config.target.column]: publicUrl })
      .eq('id', entityId);
    if (error) console.warn(`Failed to update ${config.target.table}:`, error);

    return {
      success: true,
      data: { id: fileName, url: publicUrl, alt, caption },
    };
  } catch (error) {
    return { success: false, error: `Unexpected error: ${error}` };
  }
}

/** Clears a single-file field and removes its file when it lives in this project's storage. */
export async function deleteFile(
  uploadType: UploadType,
  entityId: string,
  url: string
): Promise<DeleteResult> {
  const config: UploadConfig = UPLOAD_CONFIGS[uploadType];
  if (!config.target) {
    return { success: false, error: 'Gallery images are removed one by one' };
  }

  const supabase = createBrowserSupabase();
  const { error } = await supabase
    .from(config.target.table)
    .update({ [config.target.column]: null })
    .eq('id', entityId);
  if (error) {
    return {
      success: false,
      error: `Could not clear the file: ${error.message}`,
    };
  }

  await removeStorageFiles(supabase, config.bucket, [
    storagePath(url, config.bucket),
  ]);
  return { success: true };
}

export async function deleteProjectImage(id: string): Promise<DeleteResult> {
  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from('project_images')
    .delete()
    .eq('id', id)
    .select('storage_path')
    .single();

  if (error) {
    return {
      success: false,
      error: `Could not delete the image: ${error.message}`,
    };
  }

  await removeStorageFiles(supabase, UPLOAD_CONFIGS.project_image.bucket, [
    data.storage_path,
  ]);
  return { success: true };
}

export async function getProjectImages(
  projectId: string
): Promise<UploadedFile[]> {
  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from('project_images')
    .select('id, url, alt, caption')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching project images:', error);
    return [];
  }

  return data.map((image) => ({
    id: image.id,
    url: image.url,
    alt: image.alt || 'Project image',
    caption: image.caption ?? undefined,
  }));
}

export type { UploadedFile as ProjectImage };
