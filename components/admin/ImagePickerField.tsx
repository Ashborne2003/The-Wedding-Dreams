'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { OptimizeImageOptions } from '@/lib/image-upload';
import { isSafeMediaUrl, uploadImageToCloud } from '@/lib/cloud-media';
import {
  isSupabaseConfigured,
  isSupabaseStorageUrl,
  SUPABASE_STORAGE_BUCKET,
} from '@/lib/supabaseClient';
import { isIdbMediaUrl } from '@/lib/mediaDB';
import { LuxuryImage } from '@/components/ui/LuxuryImage';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  fallbackImage?: string;
  aspectClass?: string;
  optimizeOptions?: OptimizeImageOptions;
  helperText?: string;
  storageFolder?: string;
  maxBytes?: number;
}

export function ImagePickerField({
  label,
  value,
  onChange,
  fallbackImage = '/images/hero-destination-palace.jpg',
  aspectClass = 'aspect-[16/10]',
  optimizeOptions,
  helperText,
  storageFolder = 'images',
  maxBytes,
}: ImagePickerFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMeta, setStatusMeta] = useState<string | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStatusMeta(null);
    setUsedFallback(false);
    if (maxBytes && file.size > maxBytes) {
      const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
      setError(`File exceeds the ${maxMb} MB limit. Please choose a smaller image.`);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setIsProcessing(true);
    try {
      const result = await uploadImageToCloud(file, {
        folder: storageFolder,
        optimizeOptions,
      });
      onChange(result.url);
      setStatusMeta(result.statusMessage);
      setUsedFallback(result.usedFallback);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload image file. Please try PNG, JPG, or WebP.'
      );
    } finally {
      setIsProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const isLocalBinary = value.startsWith('data:image/') || isIdbMediaUrl(value);
  const isCloudStored = isSupabaseStorageUrl(value);

  const defaultHelper = isSupabaseConfigured
    ? `Uploads directly to Supabase Storage (${SUPABASE_STORAGE_BUCKET}) up to 10 MB, or paste any image URL.`
    : `Paste an image URL or upload up to 10 MB (uses Supabase Storage "${SUPABASE_STORAGE_BUCKET}" when configured, with local preview fallback).`;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#1E1614]">{label}</label>
        <div className="flex items-center gap-2.5">
          {isCloudStored && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1E1614] bg-[#F3EBE0] border border-[#C59B27]/40 px-2 py-0.5">
              <Cloud className="w-3 h-3 text-[#C59B27]" />
              <span>Supabase Storage</span>
            </span>
          )}
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setStatusMeta(null);
                setUsedFallback(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#9E1B24] hover:text-[#1E1614] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove Photo</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Thumbnail Preview */}
      <div
        className={`relative w-full ${aspectClass} bg-[#F3EBE0] border border-[#C59B27]/35 overflow-hidden flex items-center justify-center`}
      >
        {value ? (
          <LuxuryImage
            src={value}
            alt={label}
            sizes="(max-width: 768px) 100vw, 480px"
            className="object-cover"
          />
        ) : (
          <div className="text-center p-4 space-y-1.5 text-[#5C4F47]">
            <ImageIcon
              className="w-6 h-6 text-[#C59B27] mx-auto"
              strokeWidth={1.4}
            />
            <p className="text-xs">No image selected</p>
          </div>
        )}
      </div>

      {/* URL Input + Upload Button Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <input
          type="text"
          value={isLocalBinary ? '' : value}
          onChange={(e) => {
            const nextVal = e.target.value;
            setStatusMeta(null);
            setUsedFallback(false);
            if (!isSafeMediaUrl(nextVal)) {
              setError('Please enter a valid https://, http://, or /images/ URL.');
              return;
            }
            setError(null);
            onChange(nextVal);
          }}
          placeholder={
            isLocalBinary
              ? 'Local uploaded image active (or paste a new URL to replace)'
              : 'Paste image URL (https://... or /images/...)'
          }
          className="flex-1 h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24]"
        />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="hidden"
        />

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileRef.current?.click()}
          className="h-10 px-3.5 border border-[#9E1B24]/50 bg-[#FFFDF9] hover:bg-[#9E1B24] text-[#9E1B24] hover:text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          {isProcessing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{isProcessing ? 'Optimizing image...' : 'Upload Photo'}</span>
        </button>

        {!value && fallbackImage && (
          <button
            type="button"
            onClick={() => onChange(fallbackImage)}
            className="h-10 px-3 border border-[#C59B27]/40 bg-[#FBF7F0] text-[11px] text-[#5C4F47] hover:text-[#1E1614] cursor-pointer whitespace-nowrap"
          >
            Use Archive Default
          </button>
        )}
      </div>

      {statusMeta && (
        <p
          className={`text-[11px] font-medium flex items-start gap-1.5 ${
            usedFallback ? 'text-[#5C4F47]' : 'text-[#1E1614]'
          }`}
        >
          <CheckCircle2
            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
              usedFallback ? 'text-[#C59B27]' : 'text-[#9E1B24]'
            }`}
          />
          <span>{statusMeta}</span>
        </p>
      )}
      {error ? (
        <p className="text-[11px] text-[#9E1B24] font-medium">{error}</p>
      ) : (
        <p className="text-[11px] text-[#5C4F47]">
          {helperText || defaultHelper}
        </p>
      )}
    </div>
  );
}
