import {
  CLOUDINARY_UPLOAD_PRESET,
  getCloudinaryVideoUploadUrl,
  isCloudinaryConfigured,
  isSupabaseConfigured,
  supabase,
  SUPABASE_STORAGE_BUCKET,
} from '@/lib/supabaseClient';
import {
  formatFileSize,
  MAX_IMAGE_UPLOAD_BYTES,
  optimizeUploadedImage,
  OptimizeImageOptions,
} from '@/lib/image-upload';
import { compressImageToWebp } from '@/lib/compressImageToWebp';
import {
  formatBytesHuman,
  inspectVideoFile,
  saveMediaBlob,
  VideoMetadataResult,
} from '@/lib/mediaDB';

export interface CloudImageUploadResult {
  url: string;
  storage: 'supabase' | 'indexeddb' | 'local';
  sizeBytes: number;
  path?: string;
  statusMessage: string;
  usedFallback: boolean;
}

export interface CloudVideoUploadResult {
  url: string;
  publicId?: string;
  storage: 'cloudinary' | 'indexeddb';
  sizeBytes: number;
  durationSec: number;
  statusMessage: string;
  usedFallback: boolean;
}

export interface CloudResumeUploadResult {
  url: string;
  fileName: string;
  storage: 'supabase' | 'indexeddb';
  sizeBytes: number;
  path?: string;
  statusMessage: string;
  usedFallback: boolean;
}

export const MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates that a user-pasted media URL uses a safe protocol.
 * Blocks javascript:, vbscript:, and arbitrary non-image data: payloads.
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('idb://')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validates optional external HTTP/HTTPS links (e.g., LinkedIn or Portfolio URLs).
 */
export function isSafeExternalHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeFileName(name: string, fallbackExt: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!base) return `upload.${fallbackExt}`;
  return base.slice(0, 96);
}

/**
 * Uploads an image to Supabase Storage (`wedding-media` bucket) at
 * `images/<timestamp>-<filename>` and returns its public URL.
 * Gracefully falls back to local optimized preview / IndexedDB when offline,
 * unconfigured, or if bucket upload fails.
 */
export async function uploadImageToCloud(
  file: File,
  options?: {
    folder?: string;
    optimizeOptions?: OptimizeImageOptions;
  }
): Promise<CloudImageUploadResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a PNG, JPG, WebP, or SVG image file.');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image must be 10 MB or smaller.');
  }

  const folder = (options?.folder || 'images').replace(/^\/+|\/+$/g, '');
  const optimization = await compressImageToWebp(file, {
    maxWidth: options?.optimizeOptions?.maxWidth ?? 1920,
    quality: options?.optimizeOptions?.quality ?? 0.82,
  });
  const processedFile = optimization.file;
  const savingsSuffix = optimization.compressed
    ? ` (${optimization.savingsLabel})`
    : ` (${formatFileSize(processedFile.size)})`;
  const safeName = sanitizeFileName(processedFile.name, 'webp');
  const storagePath = `${folder}/${Date.now()}-${safeName}`;

  let fallbackReason: string | null = null;

  if (isSupabaseConfigured && supabase) {
    try {
      const { error: uploadError } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(storagePath, processedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: processedFile.type || 'image/webp',
        });

      if (uploadError) {
        fallbackReason = uploadError.message;
      } else {
        const { data: publicUrlData } = supabase.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .getPublicUrl(storagePath);

        if (publicUrlData?.publicUrl) {
          return {
            url: publicUrlData.publicUrl,
            storage: 'supabase',
            sizeBytes: processedFile.size,
            path: storagePath,
            statusMessage: optimization.compressed
              ? `Compressed & uploaded "${processedFile.name}" ${savingsSuffix} to Supabase Storage.`
              : `Uploaded "${processedFile.name}" ${savingsSuffix} to Supabase Storage.`,
            usedFallback: false,
          };
        }
        fallbackReason = 'Could not resolve public URL from Supabase Storage.';
      }
    } catch (err) {
      fallbackReason =
        err instanceof Error ? err.message : 'Network error during upload.';
    }
  } else {
    fallbackReason = 'Supabase Storage not configured yet';
  }

  // Graceful Fallback: HTML5 Canvas optimization (or IndexedDB if canvas fails)
  try {
    const { dataUrl, outputBytes } = await optimizeUploadedImage(
      processedFile,
      options?.optimizeOptions
    );
    return {
      url: dataUrl,
      storage: 'local',
      sizeBytes: outputBytes,
      statusMessage: `Saved "${file.name}" locally (${formatFileSize(
        outputBytes
      )}) — ${fallbackReason}.`,
      usedFallback: true,
    };
  } catch {
    const saved = await saveMediaBlob(file, {
      name: file.name,
      kind: 'image',
    });
    return {
      url: saved.ref,
      storage: 'indexeddb',
      sizeBytes: saved.sizeBytes,
      statusMessage: `Saved "${file.name}" to local IndexedDB preview — ${fallbackReason}.`,
      usedFallback: true,
    };
  }
}

interface CloudinaryResponse {
  secure_url?: string;
  public_id?: string;
  bytes?: number;
  duration?: number;
  error?: { message?: string };
}

function sendCloudinaryVideoXHR(
  endpoint: string,
  file: File,
  folder: string,
  onProgress?: (percent: number) => void
): Promise<CloudinaryResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('resource_type', 'video');
    if (folder) {
      formData.append('folder', folder);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as CloudinaryResponse;
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          onProgress?.(100);
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed.error?.message ||
                `Cloudinary upload failed (HTTP ${xhr.status}).`
            )
          );
        }
      } catch {
        reject(new Error('Unexpected response from Cloudinary upload server.'));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          'Network error while uploading video to Cloudinary. Falling back to local vault.'
        )
      );
    };

    xhr.onabort = () => {
      reject(new Error('Video upload was cancelled.'));
    };

    xhr.open('POST', endpoint, true);
    xhr.send(formData);
  });
}

/**
 * Uploads large videos (up to 500 MB Hero / 100 MB Gallery) directly to Cloudinary
 * unsigned upload endpoint with real-time 0%–100% progress tracking.
 * Gracefully falls back to raw binary IndexedDB vault if offline or unconfigured.
 */
export async function uploadVideoToCloudinary(
  file: File,
  options: {
    maxBytes: number;
    folder?: string;
    onProgress?: (percent: number) => void;
    onStage?: (stageLabel: string) => void;
  }
): Promise<CloudVideoUploadResult> {
  if (!file.type.startsWith('video/')) {
    throw new Error('Please select a valid video file (MP4, WebM, or MOV).');
  }

  const maxMB = Math.round(options.maxBytes / (1024 * 1024));
  if (file.size > options.maxBytes) {
    throw new Error(
      `Video exceeds the ${maxMB} MB limit (${formatBytesHuman(
        file.size
      )} selected). Please trim or compress below ${maxMB} MB.`
    );
  }

  options.onStage?.('Inspecting video duration & dimensions...');
  options.onProgress?.(0);

  let meta: VideoMetadataResult = {
    durationSec: 0,
    width: 0,
    height: 0,
    sizeBytes: file.size,
  };
  try {
    meta = await inspectVideoFile(file);
  } catch {
    // Allow upload to continue even if browser cannot decode codec metadata locally
  }

  const endpoint = getCloudinaryVideoUploadUrl();
  let fallbackReason: string | null = null;

  if (isCloudinaryConfigured && endpoint) {
    try {
      options.onStage?.(
        `Uploading "${file.name}" (${formatBytesHuman(
          file.size
        )}) to Cloudinary...`
      );
      const result = await sendCloudinaryVideoXHR(
        endpoint,
        file,
        options.folder || 'the-wedding-dreams/videos',
        options.onProgress
      );

      if (result.secure_url) {
        const finalDuration =
          typeof result.duration === 'number' && result.duration > 0
            ? result.duration
            : meta.durationSec;
        const finalBytes =
          typeof result.bytes === 'number' && result.bytes > 0
            ? result.bytes
            : file.size;

        return {
          url: result.secure_url,
          publicId: result.public_id,
          storage: 'cloudinary',
          sizeBytes: finalBytes,
          durationSec: finalDuration,
          statusMessage: `Uploaded "${file.name}" (${formatBytesHuman(
            finalBytes
          )}${finalDuration ? ` · ${Math.round(finalDuration)}s` : ''}) to Cloudinary.`,
          usedFallback: false,
        };
      }
      fallbackReason = 'Cloudinary did not return a secure video URL.';
    } catch (err) {
      fallbackReason =
        err instanceof Error ? err.message : 'Cloudinary upload failed.';
    }
  } else {
    fallbackReason = 'Cloudinary cloud name not configured yet';
  }

  // Graceful Fallback: Save raw binary Blob directly into IndexedDB vault
  options.onStage?.(
    `Saving "${file.name}" (${formatBytesHuman(
      file.size
    )}) to local IndexedDB fallback vault...`
  );
  options.onProgress?.(55);

  const saved = await saveMediaBlob(file, {
    name: file.name,
    kind: 'video',
    durationSec: meta.durationSec,
  });
  options.onProgress?.(100);

  return {
    url: saved.ref,
    storage: 'indexeddb',
    sizeBytes: saved.sizeBytes,
    durationSec: meta.durationSec,
    statusMessage: `Saved "${file.name}" to local IndexedDB vault (${formatBytesHuman(
      saved.sizeBytes
    )}) — ${fallbackReason}.`,
    usedFallback: true,
  };
}

const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream', // Some browsers report .doc/.docx as generic stream
  '',
]);

/**
 * Uploads a candidate resume (.pdf, .doc, .docx, max 5 MB) to Supabase Storage
 * (`wedding-media` bucket) under `resumes/<timestamp>-<filename>` with graceful
 * IndexedDB fallback when offline or unconfigured.
 */
export async function uploadResumeToCloud(
  file: File,
  options?: { maxBytes?: number; folder?: string }
): Promise<CloudResumeUploadResult> {
  const maxBytes = options?.maxBytes ?? MAX_RESUME_UPLOAD_BYTES;
  const folder = options?.folder ?? 'resumes';
  const lowerName = file.name.trim().toLowerCase();
  const hasAllowedExt = ALLOWED_RESUME_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  if (!hasAllowedExt) {
    throw new Error(
      'Please upload your document as a PDF (.pdf), Word (.doc), or Word (.docx) file.'
    );
  }
  if (file.type && !ALLOWED_RESUME_MIME_TYPES.has(file.type)) {
    throw new Error(
      'Unsupported file format. Please upload a valid PDF, DOC, or DOCX document.'
    );
  }
  if (file.size <= 0) {
    throw new Error('Selected file appears to be empty.');
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(
      `File exceeds the ${maxMb} MB limit (${formatFileSize(
        file.size
      )} selected). Please compress your file under ${maxMb} MB.`
    );
  }

  const safeName = sanitizeFileName(file.name, 'pdf');
  const storagePath = `${folder}/${Date.now()}-${safeName}`;
  let fallbackReason: string | null = null;

  if (isSupabaseConfigured && supabase) {
    try {
      const contentType = lowerName.endsWith('.pdf')
        ? 'application/pdf'
        : lowerName.endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/msword';

      const { error: uploadError } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType,
        });

      if (uploadError) {
        fallbackReason = uploadError.message;
      } else {
        const { data: publicUrlData } = supabase.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .getPublicUrl(storagePath);

        if (publicUrlData?.publicUrl) {
          return {
            url: publicUrlData.publicUrl,
            fileName: file.name,
            storage: 'supabase',
            sizeBytes: file.size,
            path: storagePath,
            statusMessage: `Uploaded "${file.name}" (${formatFileSize(
              file.size
            )}) to Supabase Storage (${SUPABASE_STORAGE_BUCKET}).`,
            usedFallback: false,
          };
        }
        fallbackReason = 'Could not resolve public URL from Supabase Storage.';
      }
    } catch (err) {
      fallbackReason =
        err instanceof Error ? err.message : 'Network error during upload.';
    }
  } else {
    fallbackReason = 'Supabase Storage offline or not configured yet';
  }

  const saved = await saveMediaBlob(file, {
    name: file.name,
    kind: 'document',
  });

  return {
    url: saved.ref,
    fileName: file.name,
    storage: 'indexeddb',
    sizeBytes: saved.sizeBytes,
    statusMessage: `Saved "${file.name}" (${formatFileSize(
      saved.sizeBytes
    )}) in local browser vault — ${fallbackReason}.`,
    usedFallback: true,
  };
}
