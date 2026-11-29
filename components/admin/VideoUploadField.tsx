'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Eye,
  Film,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatBytesHuman,
  formatDurationSec,
  HERO_VIDEO_MAX_BYTES,
  isIdbMediaUrl,
} from '@/lib/mediaDB';
import { isSafeMediaUrl, uploadVideoToCloudinary } from '@/lib/cloud-media';
import {
  CLOUDINARY_UPLOAD_PRESET,
  isCloudinaryConfigured,
  isCloudinaryUrl,
} from '@/lib/supabaseClient';
import { LuxuryVideoPlayer } from '@/components/ui/LuxuryVideoPlayer';

interface VideoUploadFieldProps {
  label?: string;
  videoUrl: string;
  posterUrl?: string;
  videoSizeBytes?: number;
  videoDurationSec?: number;
  videoFileName?: string;
  videoPublicId?: string;
  maxBytes?: number;
  recommendedLabel?: string;
  softDurationWarnSec?: number;
  cloudFolder?: string;
  onChange: (next: {
    videoUrl: string;
    videoSizeBytes?: number;
    videoDurationSec?: number;
    videoFileName?: string;
    videoPublicId?: string;
  }) => void;
  onNotify?: (msg: string) => void;
}

export function VideoUploadField({
  label = 'Hero Background Film (MP4 / WebM)',
  videoUrl,
  posterUrl,
  videoSizeBytes,
  videoDurationSec,
  videoFileName,
  videoPublicId,
  maxBytes = HERO_VIDEO_MAX_BYTES,
  recommendedLabel = 'Max 500 MB · Recommended 30 – 45 seconds',
  softDurationWarnSec = 60,
  cloudFolder = 'the-wedding-dreams/hero',
  onChange,
  onNotify,
}: VideoUploadFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [savingStage, setSavingStage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [durationNotice, setDurationNotice] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const isVaultVideo = isIdbMediaUrl(videoUrl);
  const isCloudVideo = isCloudinaryUrl(videoUrl);

  const handleVideoFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setDurationNotice(null);
    setStatusNotice(null);
    setUploadPercent(0);
    setIsSaving(true);

    try {
      const result = await uploadVideoToCloudinary(file, {
        maxBytes,
        folder: cloudFolder,
        onProgress: (pct) => setUploadPercent(pct),
        onStage: (stage) => setSavingStage(stage),
      });

      if (result.durationSec > softDurationWarnSec) {
        setDurationNotice(
          `Heads up: This video is ${Math.round(
            result.durationSec
          )}s (${formatDurationSec(
            result.durationSec
          )}). Clips of 30–45s loop most seamlessly in the Hero carousel, though this video is still saved.`
        );
      }

      onChange({
        videoUrl: result.url,
        videoSizeBytes: result.sizeBytes,
        videoDurationSec: result.durationSec,
        videoFileName: file.name,
        videoPublicId: result.publicId,
      });

      setStatusNotice(result.statusMessage);
      onNotify?.(result.statusMessage);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not upload video. Please try MP4, WebM, or MOV.';
      setError(msg);
      onNotify?.(msg);
    } finally {
      setIsSaving(false);
      setSavingStage(null);
      setUploadPercent(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5 p-4 bg-[#FBF7F0] border border-[#C59B27]/35">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-[#9E1B24]" />
          <span>{label}</span>
        </label>
        <span className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] font-medium text-[#1E1614] tabular-nums">
          {recommendedLabel}
        </span>
      </div>

      {/* Active Video Metadata Summary */}
      {videoUrl && (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-medium text-[#1E1614] flex items-center gap-1.5 truncate">
              {isCloudVideo ? (
                <Cloud className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
              )}
              <span className="truncate">
                {videoFileName ||
                  (isCloudVideo
                    ? 'Cloudinary HD Film Active'
                    : isVaultVideo
                    ? 'HD Film Stored in Local Fallback Vault'
                    : 'External Video URL Linked')}
              </span>
            </p>
            <p className="text-[11px] text-[#5C4F47] tabular-nums truncate">
              {isCloudVideo
                ? `Cloudinary CDN${videoPublicId ? ` (${videoPublicId})` : ''}`
                : isVaultVideo
                ? 'Local IndexedDB Vault (idb://)'
                : 'Remote Video URL'}
              {typeof videoSizeBytes === 'number' && videoSizeBytes > 0
                ? ` · ${formatBytesHuman(videoSizeBytes)}`
                : ''}
              {typeof videoDurationSec === 'number' && videoDurationSec > 0
                ? ` · ${Math.round(videoDurationSec)}s (${formatDurationSec(
                    videoDurationSec
                  )})`
                : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-2.5 py-1.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-[11px] font-medium text-[#1E1614] inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3 text-[#9E1B24]" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDurationNotice(null);
                setStatusNotice(null);
                setError(null);
                onChange({
                  videoUrl: '',
                  videoSizeBytes: undefined,
                  videoDurationSec: undefined,
                  videoFileName: undefined,
                  videoPublicId: undefined,
                });
              }}
              className="p-1.5 border border-[#9E1B24]/35 text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] cursor-pointer"
              aria-label="Remove video"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Upload + URL Input Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <input
          type="text"
          value={isVaultVideo ? '' : videoUrl}
          onChange={(e) => {
            const nextVal = e.target.value;
            setDurationNotice(null);
            setStatusNotice(null);
            if (!isSafeMediaUrl(nextVal)) {
              setError('Please enter a valid https:// or http:// video URL.');
              return;
            }
            setError(null);
            onChange({
              videoUrl: nextVal,
              videoSizeBytes: undefined,
              videoDurationSec: undefined,
              videoFileName: undefined,
              videoPublicId: undefined,
            });
          }}
          placeholder={
            isVaultVideo
              ? 'Local vault video active (or paste Cloudinary/MP4 URL to replace)'
              : 'Paste MP4/Cloudinary URL or upload up to 500 MB HD video...'
          }
          className="flex-1 h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24]"
        />

        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          onChange={(e) => void handleVideoFile(e.target.files?.[0])}
          className="hidden"
        />

        <button
          type="button"
          disabled={isSaving}
          onClick={() => fileRef.current?.click()}
          className="h-10 px-4 border border-[#9E1B24]/55 bg-[#FFFDF9] hover:bg-[#9E1B24] text-[#9E1B24] hover:text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>
            {isSaving ? `Uploading ${uploadPercent}%` : 'Upload HD Video'}
          </span>
        </button>
      </div>

      {/* Real-Time 0%–100% Upload Progress Indicator */}
      {isSaving && (
        <div className="p-3 bg-[#F3EBE0] border border-[#C59B27]/45 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#1E1614]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <Loader2 className="w-3.5 h-3.5 text-[#9E1B24] animate-spin shrink-0" />
              <span className="truncate">
                {savingStage || 'Uploading video...'}
              </span>
            </span>
            <span className="font-semibold text-[#9E1B24] tabular-nums shrink-0">
              {uploadPercent}%
            </span>
          </div>
          <div className="h-2 w-full bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden">
            <div
              className="h-full bg-[#9E1B24] transition-all duration-200"
              style={{ width: `${Math.max(4, uploadPercent)}%` }}
            />
          </div>
        </div>
      )}

      {statusNotice && !isSaving && (
        <p className="text-[11px] text-[#1E1614] font-medium flex items-start gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#9E1B24] shrink-0 mt-0.5" />
          <span>{statusNotice}</span>
        </p>
      )}

      {/* Gentle Non-Blocking Duration Advisory (>60s) */}
      {durationNotice && (
        <div className="flex items-start gap-2 px-3 py-2 bg-[#F3EBE0] border border-[#C59B27]/55 text-[11px] text-[#1E1614]">
          <AlertTriangle className="w-3.5 h-3.5 text-[#C59B27] shrink-0 mt-0.5" />
          <span>{durationNotice}</span>
        </div>
      )}

      {/* Validation Error */}
      {error && (
        <p className="text-[11px] text-[#9E1B24] font-medium">{error}</p>
      )}

      <p className="text-[11px] text-[#5C4F47]">
        {isCloudinaryConfigured
          ? `Uploads directly to Cloudinary (${CLOUDINARY_UPLOAD_PRESET}) with live progress tracking and falls back to IndexedDB if offline.`
          : `Supports direct Cloudinary video upload (preset "${CLOUDINARY_UPLOAD_PRESET}") when configured, with automatic IndexedDB fallback vault.`}
      </p>

      {/* On-Demand Preview Lightbox */}
      {previewOpen && videoUrl && (
        <div
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[85] bg-[#1E1614]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#FFFDF9] border border-[#C59B27]/60 overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#F3EBE0] border-b border-[#C59B27]/35 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                  Hero Film Preview
                </p>
                <p className="text-xs font-medium text-[#1E1614] tabular-nums">
                  {videoFileName || 'Hero Background Video'}
                  {videoSizeBytes ? ` · ${formatBytesHuman(videoSizeBytes)}` : ''}
                  {videoDurationSec ? ` · ${Math.round(videoDurationSec)}s` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close video preview"
                className="p-1.5 border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full">
              <LuxuryVideoPlayer
                src={videoUrl}
                posterUrl={posterUrl}
                title={videoFileName || 'Hero Film Preview'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
