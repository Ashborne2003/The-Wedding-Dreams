'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cloud,
  Eye,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MediaGalleryItem } from '@/lib/twd-types';
import {
  formatBytesHuman,
  formatDurationSec,
  GALLERY_VIDEO_MAX_BYTES,
  isIdbMediaUrl,
} from '@/lib/mediaDB';
import {
  isSafeMediaUrl,
  uploadImageToCloud,
  uploadVideoToCloudinary,
} from '@/lib/cloud-media';
import {
  isCloudinaryUrl,
  isSupabaseStorageUrl,
} from '@/lib/supabaseClient';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { LuxuryVideoPlayer } from '@/components/ui/LuxuryVideoPlayer';

interface MediaGalleryManagerProps {
  label?: string;
  items: MediaGalleryItem[];
  onChange: (next: MediaGalleryItem[]) => void;
  fallbackPoster?: string;
  coverUrl?: string;
  onSetCover?: (url: string) => void;
  onNotify?: (msg: string) => void;
  maxPhotos?: number;
  maxPhotoBytes?: number;
  maxVideos?: number;
  maxVideoBytes?: number;
}

export function MediaGalleryManager({
  label = 'Photo & Video Mixed Gallery',
  items,
  onChange,
  fallbackPoster = '/images/hero-destination-palace.jpg',
  coverUrl,
  onSetCover,
  onNotify,
  maxPhotos,
  maxPhotoBytes,
  maxVideos,
  maxVideoBytes,
}: MediaGalleryManagerProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [advisory, setAdvisory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Paste URL sub-form
  const [urlPanelOpen, setUrlPanelOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlType, setUrlType] = useState<'image' | 'video'>('image');
  const [urlCaption, setUrlCaption] = useState('');

  // Preview lightbox
  const [previewItem, setPreviewItem] = useState<MediaGalleryItem | null>(null);

  const handleUploadPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setAdvisory(null);

    const files = Array.from(fileList);
    const existingPhotos = items.filter((m) => m.type === 'image').length;
    if (maxPhotos && existingPhotos + files.length > maxPhotos) {
      const msg = `Maximum ${maxPhotos} portfolio photos allowed (${existingPhotos} already added).`;
      setError(msg);
      onNotify?.(msg);
      if (photoInputRef.current) photoInputRef.current.value = '';
      return;
    }
    if (maxPhotoBytes) {
      const oversized = files.find((f) => f.size > maxPhotoBytes);
      if (oversized) {
        const maxMb = Math.round((maxPhotoBytes / (1024 * 1024)) * 10) / 10;
        const msg = `"${oversized.name}" exceeds the ${maxMb} MB per-photo limit.`;
        setError(msg);
        onNotify?.(msg);
        if (photoInputRef.current) photoInputRef.current.value = '';
        return;
      }
    }

    setIsProcessing(true);
    setUploadPercent(null);

    const created: MediaGalleryItem[] = [];
    let cloudCount = 0;
    let lastStatusMsg = '';

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setStatusMessage(
          `Optimizing image ${i + 1} of ${files.length}: "${file.name}"...`
        );
        const uploaded = await uploadImageToCloud(file, {
          folder: 'images/gallery',
          optimizeOptions: {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.82,
          },
        });
        if (uploaded.storage === 'supabase') cloudCount += 1;
        lastStatusMsg = uploaded.statusMessage;

        created.push({
          id: `media-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'image',
          url: uploaded.url,
          fileName: file.name,
          sizeBytes: uploaded.sizeBytes,
        });
      }
      if (created.length > 0) {
        onChange([...items, ...created]);
        onNotify?.(
          created.length === 1 && lastStatusMsg
            ? lastStatusMsg
            : cloudCount === created.length
              ? `Compressed & uploaded ${created.length} photos to Supabase Storage.`
              : `Added ${created.length} photos to gallery (${cloudCount} cloud, ${
                  created.length - cloudCount
                } local fallback).`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to process photo upload.';
      setError(msg);
      onNotify?.(msg);
    } finally {
      setIsProcessing(false);
      setStatusMessage(null);
      setUploadPercent(null);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleUploadVideos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setAdvisory(null);

    const files = Array.from(fileList);
    const existingVideos = items.filter((m) => m.type === 'video').length;
    if (maxVideos && existingVideos + files.length > maxVideos) {
      const msg = `Maximum ${maxVideos} walkthrough videos allowed (${existingVideos} already added).`;
      setError(msg);
      onNotify?.(msg);
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    const effectiveVideoLimit = maxVideoBytes ?? GALLERY_VIDEO_MAX_BYTES;
    const oversizedVid = files.find((f) => f.size > effectiveVideoLimit);
    if (oversizedVid) {
      const maxMb = Math.round(effectiveVideoLimit / (1024 * 1024));
      const msg = `"${oversizedVid.name}" exceeds the ${maxMb} MB per-video limit.`;
      setError(msg);
      onNotify?.(msg);
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    setIsProcessing(true);
    setUploadPercent(0);

    const created: MediaGalleryItem[] = [];
    let cloudCount = 0;

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        try {
          const uploaded = await uploadVideoToCloudinary(file, {
            maxBytes: effectiveVideoLimit,
            folder: 'the-wedding-dreams/gallery',
            onProgress: (pct) => setUploadPercent(pct),
            onStage: (stage) =>
              setStatusMessage(
                files.length > 1 ? `[${i + 1}/${files.length}] ${stage}` : stage
              ),
          });

          if (uploaded.durationSec > 35) {
            setAdvisory(
              `"${file.name}" is ${Math.round(
                uploaded.durationSec
              )}s (${formatDurationSec(
                uploaded.durationSec
              )}). Recommended gallery highlight duration is up to 30 seconds — video was still saved.`
            );
          }

          if (uploaded.storage === 'cloudinary') cloudCount += 1;

          created.push({
            id: `media-vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            type: 'video',
            url: uploaded.url,
            publicId: uploaded.publicId,
            posterUrl: fallbackPoster,
            fileName: file.name,
            sizeBytes: uploaded.sizeBytes,
            durationSec: uploaded.durationSec,
          });
        } catch (fileErr) {
          const msg =
            fileErr instanceof Error
              ? fileErr.message
              : `Could not upload "${file.name}".`;
          setError(msg);
          onNotify?.(msg);
        }
      }

      if (created.length > 0) {
        onChange([...items, ...created]);
        const summary = created
          .map(
            (c) =>
              `${c.fileName || 'Video'} (${formatBytesHuman(
                c.sizeBytes || 0
              )}${c.durationSec ? ` · ${Math.round(c.durationSec)}s` : ''})`
          )
          .join(', ');
        onNotify?.(
          cloudCount === created.length
            ? `Uploaded to Cloudinary: ${summary}.`
            : `Saved gallery video: ${summary} (local IndexedDB fallback).`
        );
      }
    } finally {
      setIsProcessing(false);
      setStatusMessage(null);
      setUploadPercent(null);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isSafeMediaUrl(trimmed)) {
      setError('Please enter a valid https://, http://, or /images/ URL.');
      return;
    }
    setError(null);
    const created: MediaGalleryItem = {
      id: `media-url-${Date.now()}`,
      type: urlType,
      url: trimmed,
      posterUrl: urlType === 'video' ? fallbackPoster : undefined,
      caption: urlCaption.trim() || undefined,
    };
    onChange([...items, created]);
    setUrlInput('');
    setUrlCaption('');
    setUrlPanelOpen(false);
    onNotify?.(
      `Added ${urlType === 'video' ? 'video URL' : 'photo URL'} to gallery.`
    );
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const videoCount = items.filter((i) => i.type === 'video').length;
  const photoCount = items.filter((i) => i.type === 'image').length;

  return (
    <div className="space-y-3.5 pt-3 border-t border-[#C59B27]/30">
      {/* Header + Limit Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#1E1614]">{label}</p>
          <p className="text-[11px] text-[#5C4F47] tabular-nums">
            {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'} · {videoCount}{' '}
            {videoCount === 1 ? 'Video' : 'Videos'}
          </p>
        </div>
        <span className="px-2.5 py-1 bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] font-medium text-[#1E1614] tabular-nums">
          Videos: Max 100 MB · Recommended up to 30s
        </span>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleUploadPhotos(e.target.files)}
          className="hidden"
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          multiple
          onChange={(e) => void handleUploadVideos(e.target.files)}
          className="hidden"
        />

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => photoInputRef.current?.click()}
          className="px-3 py-2 border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          <Upload className="w-3.5 h-3.5 text-[#C59B27]" />
          <span>Upload Photos</span>
        </button>

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => videoInputRef.current?.click()}
          className="px-3 py-2 border border-[#9E1B24]/50 bg-[#FFFDF9] hover:bg-[#9E1B24] text-xs font-medium text-[#9E1B24] hover:text-[#FFFDF9] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          <Film className="w-3.5 h-3.5" />
          <span>Upload Videos (Max 100 MB)</span>
        </button>

        <button
          type="button"
          onClick={() => setUrlPanelOpen((p) => !p)}
          className="px-3 py-2 border border-[#C59B27]/40 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#5C4F47] hover:text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5 text-[#C59B27]" />
          <span>Paste URL</span>
        </button>
      </div>

      {/* Paste URL Inline Form */}
      {urlPanelOpen && (
        <div className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={urlType}
              onChange={(e) =>
                setUrlType(e.target.value as 'image' | 'video')
              }
              aria-label="Select URL media type"
              className="h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614]"
            >
              <option value="image">Photo URL</option>
              <option value="video">Video URL (MP4/Cloudinary)</option>
            </select>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={
                urlType === 'video'
                  ? 'https://res.cloudinary.com/...mp4'
                  : 'https://...jpg or /images/...'
              }
              className="flex-1 min-w-[200px] h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={urlCaption}
              onChange={(e) => setUrlCaption(e.target.value)}
              placeholder="Optional caption..."
              className="flex-1 h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614]"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="h-9 px-4 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Progress / Status Feedback */}
      {isProcessing && (
        <div className="p-3 bg-[#F3EBE0] border border-[#C59B27]/45 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#1E1614]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <Loader2 className="w-3.5 h-3.5 text-[#9E1B24] animate-spin shrink-0" />
              <span className="truncate">
                {statusMessage || 'Uploading media...'}
              </span>
            </span>
            {typeof uploadPercent === 'number' && (
              <span className="font-semibold text-[#9E1B24] tabular-nums shrink-0">
                {uploadPercent}%
              </span>
            )}
          </div>
          {typeof uploadPercent === 'number' && (
            <div className="h-2 w-full bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden">
              <div
                className="h-full bg-[#9E1B24] transition-all duration-200"
                style={{ width: `${Math.max(4, uploadPercent)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {advisory && (
        <div className="flex items-start gap-2 px-3 py-2 bg-[#F3EBE0] border border-[#C59B27]/50 text-[11px] text-[#1E1614]">
          <AlertTriangle className="w-3.5 h-3.5 text-[#C59B27] shrink-0 mt-0.5" />
          <span>{advisory}</span>
        </div>
      )}

      {error && (
        <p className="text-[11px] text-[#9E1B24] font-medium">{error}</p>
      )}

      {/* Gallery Items List (Reorder, Preview, Delete) */}
      {items.length === 0 ? (
        <div className="p-5 bg-[#FBF7F0] border border-dashed border-[#C59B27]/40 text-center text-xs text-[#5C4F47]">
          No additional gallery photos or videos yet. Upload photos to Supabase
          Storage or HD walkthrough clips to Cloudinary (up to 100 MB each).
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const isCloud =
              isCloudinaryUrl(item.url) || isSupabaseStorageUrl(item.url);
            return (
              <div
                key={item.id}
                className="p-3 bg-[#FBF7F0] border border-[#C59B27]/35 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Thumbnail Preview */}
                  <div className="relative w-16 h-11 bg-[#F3EBE0] border border-[#C59B27]/35 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.type === 'image' ? (
                      <LuxuryImage
                        src={item.url}
                        alt={item.caption || item.fileName || 'Gallery photo'}
                        sizes="64px"
                      />
                    ) : (
                      <>
                        <LuxuryImage
                          src={item.posterUrl || fallbackPoster}
                          alt={item.fileName || 'Gallery video'}
                          sizes="64px"
                          className="object-cover opacity-80"
                        />
                        <span className="relative z-10 w-6 h-6 bg-[#1E1614]/75 text-[#F3DF99] flex items-center justify-center">
                          <Film className="w-3.5 h-3.5" />
                        </span>
                      </>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-medium inline-flex items-center gap-1 ${
                          item.type === 'video'
                            ? 'bg-[#9E1B24] text-[#FFFDF9]'
                            : 'bg-[#F3EBE0] border border-[#C59B27]/35 text-[#1E1614]'
                        }`}
                      >
                        {item.type === 'video' ? (
                          <Film className="w-2.5 h-2.5" />
                        ) : (
                          <ImageIcon className="w-2.5 h-2.5" />
                        )}
                        <span>{item.type === 'video' ? 'Video' : 'Photo'}</span>
                      </span>

                      {isCloud && (
                        <span className="px-1.5 py-0.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-[10px] text-[#1E1614] inline-flex items-center gap-1">
                          <Cloud className="w-2.5 h-2.5 text-[#C59B27]" />
                          <span>Cloud</span>
                        </span>
                      )}

                      <span className="text-xs font-medium text-[#1E1614] truncate max-w-[200px]">
                        {item.caption ||
                          item.fileName ||
                          (item.type === 'video'
                            ? `Highlight Film 0${idx + 1}`
                            : `Gallery Frame 0${idx + 1}`)}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#5C4F47] tabular-nums truncate">
                      {isCloudinaryUrl(item.url)
                        ? 'Cloudinary HD Video'
                        : isSupabaseStorageUrl(item.url)
                        ? 'Supabase Storage'
                        : isIdbMediaUrl(item.url)
                        ? 'Local IndexedDB Vault'
                        : item.url.startsWith('data:image/')
                        ? 'Local Preview'
                        : 'Linked URL'}
                      {typeof item.sizeBytes === 'number' && item.sizeBytes > 0
                        ? ` · ${formatBytesHuman(item.sizeBytes)}`
                        : ''}
                      {item.type === 'video' &&
                      typeof item.durationSec === 'number' &&
                      item.durationSec > 0
                        ? ` · ${Math.round(
                            item.durationSec
                          )}s (${formatDurationSec(item.durationSec)})`
                        : ''}
                    </p>
                  </div>
                </div>

                {/* Reorder (← / →) + Set as Cover + Preview + Delete Controls */}
                <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                  {onSetCover && item.type === 'image' && (() => {
                    const isCover = Boolean(coverUrl && coverUrl === item.url);
                    return (
                      <button
                        type="button"
                        disabled={isCover}
                        onClick={() => {
                          onSetCover(item.url);
                          onNotify?.('Updated cover photo.');
                        }}
                        className={`px-2 py-1 border text-[10px] font-medium inline-flex items-center gap-1 transition-colors ${
                          isCover
                            ? 'bg-[#C59B27]/20 border-[#C59B27] text-[#7A5600] cursor-default'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer'
                        }`}
                      >
                        <Star
                          className={`w-2.5 h-2.5 ${
                            isCover ? 'fill-[#C59B27] text-[#C59B27]' : ''
                          }`}
                        />
                        <span>{isCover ? 'Cover' : 'Set as Cover'}</span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label="Move item left"
                    title="Move Left / Earlier"
                    className="p-1.5 border border-[#C59B27]/35 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#1E1614] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label="Move item right"
                    title="Move Right / Later"
                    className="p-1.5 border border-[#C59B27]/35 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#1E1614] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    aria-label="Preview media item"
                    className="p-1.5 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#9E1B24] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Delete media item"
                    className="p-1.5 border border-[#9E1B24]/35 bg-[#FFFDF9] hover:bg-[#9E1B24] text-[#9E1B24] hover:text-[#FFFDF9] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* On-Demand Media Preview Lightbox */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-[85] bg-[#1E1614]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#FFFDF9] border border-[#C59B27]/60 overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#F3EBE0] border-b border-[#C59B27]/35 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                  {previewItem.type === 'video'
                    ? 'Gallery Film Preview'
                    : 'Gallery Photo Preview'}
                </p>
                <p className="text-xs font-medium text-[#1E1614] tabular-nums">
                  {previewItem.caption || previewItem.fileName || 'Media Item'}
                  {previewItem.sizeBytes
                    ? ` · ${formatBytesHuman(previewItem.sizeBytes)}`
                    : ''}
                  {previewItem.durationSec
                    ? ` · ${Math.round(previewItem.durationSec)}s`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="p-1.5 border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative aspect-video w-full bg-[#1E1614]">
              {previewItem.type === 'video' ? (
                <LuxuryVideoPlayer
                  src={previewItem.url}
                  posterUrl={previewItem.posterUrl || fallbackPoster}
                  title={previewItem.caption || previewItem.fileName || 'Film'}
                />
              ) : (
                <LuxuryImage
                  src={previewItem.url}
                  alt={previewItem.caption || 'Preview'}
                  sizes="90vw"
                  className="object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
