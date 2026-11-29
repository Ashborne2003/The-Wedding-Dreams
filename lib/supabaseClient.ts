import { createClient, SupabaseClient } from '@supabase/supabase-js';

function sanitizeEnvValue(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  // Treat unreplaced bracketed placeholders as unconfigured
  if (
    trimmed.startsWith('[PASTE_') ||
    trimmed.startsWith('YOUR_') ||
    trimmed.startsWith('MY_')
  ) {
    return '';
  }
  return trimmed;
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SUPABASE_URL = sanitizeEnvValue(
  process.env.NEXT_PUBLIC_SUPABASE_URL
);

const SUPABASE_ANON_KEY = sanitizeEnvValue(
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export const SUPABASE_STORAGE_BUCKET =
  sanitizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET) ||
  'wedding-media';

export const CLOUDINARY_CLOUD_NAME = sanitizeEnvValue(
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
);

export const CLOUDINARY_UPLOAD_PRESET =
  sanitizeEnvValue(process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) ||
  'twd_unsigned';

export const isSupabaseConfigured = Boolean(
  isValidHttpUrl(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 10
);

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME.length > 0 && CLOUDINARY_UPLOAD_PRESET.length > 0
);

let supabaseSingleton: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  supabaseSingleton = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

export const supabase: SupabaseClient | null = supabaseSingleton;

export function getCloudinaryVideoUploadUrl(): string | null {
  if (!isCloudinaryConfigured) return null;
  const safeCloudName = encodeURIComponent(CLOUDINARY_CLOUD_NAME);
  return `https://api.cloudinary.com/v1_1/${safeCloudName}/video/upload`;
}

export function isSupabaseStorageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return (
    url.includes('.supabase.co/storage/v1/object/public/') ||
    (isSupabaseConfigured && url.startsWith(`${SUPABASE_URL}/storage/`))
  );
}

export function isCloudinaryUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return url.includes('res.cloudinary.com/');
}
