import { TWDStoreData } from './twd-types';

const DB_NAME = 'twd_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

export const IDB_PREFIX = 'idb://';

export const HERO_VIDEO_MAX_BYTES = 500 * 1024 * 1024; // 500 MB
export const GALLERY_VIDEO_MAX_BYTES = 100 * 1024 * 1024; // 100 MB

export interface StoredMediaRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  name: string;
  sizeBytes: number;
  kind: 'video' | 'image' | 'document';
  durationSec?: number;
  createdAt: number;
}

export interface StorageEstimateInfo {
  usageBytes: number;
  quotaBytes: number;
  availableBytes: number;
  percentUsed: number;
  vaultCount: number;
  vaultBytes: number;
  supported: boolean;
}

export interface VideoMetadataResult {
  durationSec: number;
  width: number;
  height: number;
  sizeBytes: number;
}

export function isIdbMediaUrl(url: string | undefined | null): boolean {
  return typeof url === 'string' && url.startsWith(IDB_PREFIX);
}

export function extractIdbMediaId(url: string): string {
  return url.startsWith(IDB_PREFIX) ? url.slice(IDB_PREFIX.length) : url;
}

export function buildIdbMediaUrl(id: string): string {
  return `${IDB_PREFIX}${id}`;
}

export function formatBytesHuman(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const gb = 1024 * 1024 * 1024;
  const mb = 1024 * 1024;
  if (bytes >= gb) return `${(bytes / gb).toFixed(2)} GB`;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatDurationSec(seconds: number | undefined): string {
  if (
    typeof seconds !== 'number' ||
    !Number.isFinite(seconds) ||
    seconds <= 0
  ) {
    return '0:00';
  }
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function generateMediaUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `twd-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

// Singleton IndexedDB connection
let dbPromise: Promise<IDBDatabase> | null = null;

function openMediaDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(
      new Error('IndexedDB is unavailable in this browser environment.')
    );
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open twd_media_db.'));
    };
  });

  return dbPromise;
}

/**
 * Inspects a local video File via a detached hidden <video> element without Base64 encoding.
 * Always revokes the temporary object URL immediately after reading metadata.
 */
export function inspectVideoFile(file: File): Promise<VideoMetadataResult> {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(tempUrl);
    };

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          durationSec: 0,
          width: 0,
          height: 0,
          sizeBytes: file.size,
        });
      }
    }, 8000);

    video.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      const result: VideoMetadataResult = {
        durationSec: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        sizeBytes: file.size,
      };
      cleanup();
      resolve(result);
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      cleanup();
      reject(
        new Error(
          'Could not read video metadata. Please upload an MP4, WebM, or MOV video file.'
        )
      );
    };

    video.src = tempUrl;
  });
}

/**
 * Stores raw binary Blob / File directly inside IndexedDB (`twd_media_db`)
 * and returns a lightweight `idb://<uuid>` reference for localStorage.
 * NEVER converts video binaries to Base64.
 */
export async function saveMediaBlob(
  file: Blob | File,
  meta: {
    name?: string;
    kind: 'video' | 'image' | 'document';
    durationSec?: number;
  }
): Promise<{ ref: string; id: string; sizeBytes: number }> {
  const db = await openMediaDB();
  const id = generateMediaUuid();
  const fileName =
    meta.name || (file instanceof File ? file.name : `${meta.kind}-${id}`);

  const record: StoredMediaRecord = {
    id,
    blob: file,
    mimeType:
      file.type ||
      (meta.kind === 'video'
        ? 'video/mp4'
        : meta.kind === 'document'
          ? 'application/pdf'
          : 'image/jpeg'),
    name: fileName,
    sizeBytes: file.size,
    kind: meta.kind,
    durationSec: meta.durationSec,
    createdAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(
        tx.error ||
          new Error(
            'Could not save media to browser IndexedDB vault. Available disk storage may be low.'
          )
      );
    tx.onabort = () =>
      reject(
        tx.error ||
          new Error('Media storage transaction aborted due to storage limits.')
      );
  });

  return {
    ref: buildIdbMediaUrl(id),
    id,
    sizeBytes: file.size,
  };
}

export async function getMediaRecord(
  refOrId: string
): Promise<StoredMediaRecord | null> {
  const id = extractIdbMediaId(refOrId);
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      resolve((req.result as StoredMediaRecord | undefined) ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(refOrId: string): Promise<void> {
  const id = extractIdbMediaId(refOrId);
  forceRevokeId(id);
  const db = await openMediaDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Reference-Counted Object URL Manager (Zero RAM / Memory Leaks) ---
interface CachedObjectUrlEntry {
  objectUrl: string;
  refCount: number;
}

const activeObjectUrls = new Map<string, CachedObjectUrlEntry>();
const pendingObjectUrlLoads = new Map<string, Promise<string | null>>();

function forceRevokeId(id: string): void {
  const existing = activeObjectUrls.get(id);
  if (existing) {
    URL.revokeObjectURL(existing.objectUrl);
    activeObjectUrls.delete(id);
  }
}

/**
 * Resolves an `idb://<uuid>` reference into a browser `blob:` Object URL,
 * tracking active consumers via reference counting so 300MB+ videos are cleanly
 * revoked when unmounted. Non-`idb://` URLs pass through unchanged.
 */
export async function getMediaObjectUrl(ref: string): Promise<string | null> {
  if (!ref) return null;
  if (!isIdbMediaUrl(ref)) return ref;

  const id = extractIdbMediaId(ref);
  const cached = activeObjectUrls.get(id);
  if (cached) {
    cached.refCount += 1;
    return cached.objectUrl;
  }

  let loader = pendingObjectUrlLoads.get(id);
  if (!loader) {
    loader = getMediaRecord(id)
      .then((record) => {
        if (!record || !record.blob) return null;
        const objectUrl = URL.createObjectURL(record.blob);
        activeObjectUrls.set(id, { objectUrl, refCount: 0 });
        return objectUrl;
      })
      .catch(() => null)
      .finally(() => {
        pendingObjectUrlLoads.delete(id);
      });
    pendingObjectUrlLoads.set(id, loader);
  }

  const resolved = await loader;
  if (!resolved) return null;

  const entry = activeObjectUrls.get(id);
  if (entry) {
    entry.refCount += 1;
    return entry.objectUrl;
  }

  return resolved;
}

/**
 * Decrements the consumer reference count for an `idb://<uuid>` URL and revokes
 * its `blob:` URL from RAM as soon as no component is actively displaying it.
 */
export function revokeMediaObjectUrl(ref: string | undefined | null): void {
  if (!ref || !isIdbMediaUrl(ref)) return;
  const id = extractIdbMediaId(ref);
  const entry = activeObjectUrls.get(id);
  if (!entry) return;

  entry.refCount -= 1;
  if (entry.refCount <= 0) {
    URL.revokeObjectURL(entry.objectUrl);
    activeObjectUrls.delete(id);
  }
}

/**
 * Lists metadata for all blobs stored inside `twd_media_db`.
 */
export async function listAllMediaMeta(): Promise<
  Array<Omit<StoredMediaRecord, 'blob'>>
> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const items: Array<Omit<StoredMediaRecord, 'blob'>> = [];
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const rec = cursor.value as StoredMediaRecord;
        items.push({
          id: rec.id,
          mimeType: rec.mimeType,
          name: rec.name,
          sizeBytes: rec.sizeBytes || rec.blob?.size || 0,
          kind: rec.kind,
          durationSec: rec.durationSec,
          createdAt: rec.createdAt,
        });
        cursor.continue();
      } else {
        resolve(items);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Estimates browser storage quota/usage via `navigator.storage.estimate()`
 * combined with actual `twd_media_db` vault metrics.
 */
export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  let vaultCount = 0;
  let vaultBytes = 0;

  try {
    const items = await listAllMediaMeta();
    vaultCount = items.length;
    vaultBytes = items.reduce((sum, item) => sum + item.sizeBytes, 0);
  } catch {
    // Fallback cleanly if IndexedDB is unavailable
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    try {
      const est = await navigator.storage.estimate();
      const usageBytes = Math.max(est.usage || 0, vaultBytes);
      const quotaBytes = est.quota || 0;
      const availableBytes = Math.max(0, quotaBytes - usageBytes);
      const percentUsed =
        quotaBytes > 0 ? Math.min(100, (usageBytes / quotaBytes) * 100) : 0;

      return {
        usageBytes,
        quotaBytes,
        availableBytes,
        percentUsed,
        vaultCount,
        vaultBytes,
        supported: true,
      };
    } catch {
      // Fall through
    }
  }

  return {
    usageBytes: vaultBytes,
    quotaBytes: 0,
    availableBytes: 0,
    percentUsed: 0,
    vaultCount,
    vaultBytes,
    supported: false,
  };
}

/**
 * Collects every `idb://<uuid>` ID currently referenced in `twd_data_v1`.
 */
export function collectReferencedIdbIds(data: TWDStoreData): Set<string> {
  const referenced = new Set<string>();
  const recordIfIdb = (url?: string | null) => {
    if (url && isIdbMediaUrl(url)) {
      referenced.add(extractIdbMediaId(url));
    }
  };

  recordIfIdb(data.brand.logoDataUrl);
  recordIfIdb(data.siteContent.founder.portraitUrl);

  for (const slide of data.siteContent.heroSlides) {
    recordIfIdb(slide.posterUrl);
    recordIfIdb(slide.videoUrl);
  }

  for (const item of data.siteContent.scenographyItems) {
    recordIfIdb(item.imageUrl);
    item.mediaGallery?.forEach((m) => {
      recordIfIdb(m.url);
      recordIfIdb(m.posterUrl);
    });
  }

  for (const venue of data.venues) {
    recordIfIdb(venue.imageUrl);
    venue.mediaGallery?.forEach((m) => {
      recordIfIdb(m.url);
      recordIfIdb(m.posterUrl);
    });
  }

  for (const vendor of data.vendors) {
    recordIfIdb(vendor.imageUrl);
    vendor.mediaGallery?.forEach((m) => {
      recordIfIdb(m.url);
      recordIfIdb(m.posterUrl);
    });
  }

  for (const rw of data.realWeddings) {
    recordIfIdb(rw.coverImage);
    rw.galleryImages.forEach((u) => recordIfIdb(u));
    rw.mediaGallery?.forEach((m) => {
      recordIfIdb(m.url);
      recordIfIdb(m.posterUrl);
    });
  }

  for (const member of data.siteContent.teamMembers || []) {
    recordIfIdb(member.photoUrl);
  }

  for (const app of data.partnerApplications || []) {
    recordIfIdb(app.logoUrl);
    recordIfIdb(app.coverImageUrl);
    app.mediaGallery?.forEach((m) => {
      recordIfIdb(m.url);
      recordIfIdb(m.posterUrl);
    });
  }

  for (const jobApp of data.jobApplications || []) {
    recordIfIdb(jobApp.resumeUrl);
  }

  return referenced;
}

/**
 * Removes any orphaned binary blobs from `twd_media_db` that are no longer
 * referenced by any active venue, vendor, real wedding, hero slide, or decor item.
 */
export async function clearUnusedMedia(
  referencedIds: Set<string>
): Promise<{ deletedCount: number; freedBytes: number }> {
  const allItems = await listAllMediaMeta();
  const orphans = allItems.filter((item) => !referencedIds.has(item.id));
  let freedBytes = 0;

  for (const orphan of orphans) {
    await deleteMediaBlob(orphan.id);
    freedBytes += orphan.sizeBytes;
  }

  return {
    deletedCount: orphans.length,
    freedBytes,
  };
}
