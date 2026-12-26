// Domain types shared across server and client code.
//
// Reads model the UI-facing shape (optional missing fields come back as
// `undefined`). For writes, use `NullableWritable<T>` to explicitly allow
// `null` values — these translate to SQL NULLs, which is how you clear a
// column in an UPDATE.

import type { HeaderEffect } from '@constants/occasions';

export type NullableWritable<T> = {
  [K in keyof T]?: T[K] | null;
};

export type ProfileStatus = 'available' | 'busy' | 'unavailable';

export interface Profile {
  id: string;
  full_name: string;
  display_name: string;
  title?: string;
  subtitle?: string;
  bio?: string;
  location?: string;
  phone?: string;
  email?: string;
  profile_image_url?: string;
  linkedin_url?: string;
  github_url?: string;
  whatsapp_url?: string;
  status: ProfileStatus;
  response_time?: string;
  years_coding?: number;
  created_at?: string;
  updated_at?: string;
}

export interface SiteSettings {
  header_effect_enabled: boolean;
  header_effect: HeaderEffect;
}

export interface Company {
  id: string;
  name: string;
  logo_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Experience {
  id: string;
  company_id: string;
  position: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  description?: string;
  responsibilities?: string[];
  projects?: string[];
  technologies?: string[];
  is_visible: boolean;
  created_at?: string;
  updated_at?: string;
  companies?: Company;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field_of_study?: string;
  specialization?: string;
  minor_subject?: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  grade?: string;
  description?: string;
  achievements?: string[];
  activities?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  years_experience?: number;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  long_description?: string;
  category: string;
  start_date?: string;
  end_date?: string;
  year: number;
  // Hidden projects stay editable in admin but never reach the public site.
  is_visible: boolean;
  project_url?: string;
  github_url?: string;
  demo_url?: string;
  primary_tech?: string;
  tech_stack?: string[];
  team_size?: string;
  duration?: string;
  features?: string[];
  thumbnail_url?: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectImage {
  id: string;
  url: string;
  alt: string;
  caption?: string;
}

export interface Interest {
  id: string;
  name: string;
  description?: string;
  icon_emoji?: string;
  category?: string;
  proficiency_level?: string;
  years_involved?: number;
  is_featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectImageRow {
  id: string;
  project_id: string;
  url: string;
  storage_path?: string;
  alt: string;
  caption?: string;
  sort_order: number;
  created_at?: string;
}

export interface PromoCode {
  id: string;
  code: string;
  title: string;
  discount_type: 'none' | 'fixed' | 'percent';
  discount_value: number;
  perks: string[];
  eligible_targets: string[];
  starts_at?: string;
  expires_at?: string;
  max_uses?: number;
  uses_count: number;
  applied_count: number;
  referrer_name?: string;
  notes?: string;
  is_active: boolean;
  /** Listed publicly as a deal on the Services page. */
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WebsiteTemplate {
  id: string;
  slug: string;
  name: string;
  category: string;
  description?: string;
  price: number;
  /** The same site as a custom build, shown for comparison. */
  compare_price?: number | null;
  pages?: string;
  package?: string | null;
  features: string[];
  demo_url?: string;
  preview_image_url?: string;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}
