'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { HardDrive, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  clearUnusedMedia,
  collectReferencedIdbIds,
  formatBytesHuman,
  getStorageEstimate,
  StorageEstimateInfo,
} from '@/lib/mediaDB';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';

interface StorageVaultMeterProps {
  onNotify: (msg: string) => void;
  compact?: boolean;
}

export function StorageVaultMeter({
  onNotify,
  compact = false,
}: StorageVaultMeterProps) {
  const { data } = useTWDData();
  const [estimate, setEstimate] = useState<StorageEstimateInfo | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const refreshEstimate = useCallback(async () => {
    setIsChecking(true);
    try {
      const info = await getStorageEstimate();
      setEstimate(info);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getStorageEstimate().then((info) => {
      if (active) setEstimate(info);
    });
    return () => {
      active = false;
    };
  }, [
    data.venues.length,
    data.vendors.length,
    data.realWeddings.length,
    data.siteContent.heroSlides.length,
    data.siteContent.scenographyItems.length,
  ]);

  const handleCleanup = async () => {
    setConfirmOpen(false);
    setIsCleaning(true);
    try {
      const referenced = collectReferencedIdbIds(data);
      const { deletedCount, freedBytes } = await clearUnusedMedia(referenced);
      await refreshEstimate();
      if (deletedCount === 0) {
        onNotify('Media vault is already clean — zero orphaned files found.');
      } else {
        onNotify(
          `Cleared ${deletedCount} unused media ${
            deletedCount === 1 ? 'file' : 'files'
          } and freed ${formatBytesHuman(freedBytes)}.`
        );
      }
    } catch {
      onNotify('Unable to clean IndexedDB media vault right now.');
    } finally {
      setIsCleaning(false);
    }
  };

  const usedLabel = estimate ? formatBytesHuman(estimate.usageBytes) : '—';
  const availableLabel =
    estimate && estimate.quotaBytes > 0
      ? formatBytesHuman(estimate.availableBytes)
      : 'Browser Dynamic';
  const vaultLabel = estimate ? formatBytesHuman(estimate.vaultBytes) : '0 MB';
  const percent = estimate ? Math.min(100, estimate.percentUsed) : 0;

  return (
    <div
      className={`bg-[#FFFDF9] border border-[#C59B27]/40 ${
        compact ? 'p-4 space-y-3' : 'p-5 sm:p-6 space-y-4'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 border border-[#C59B27]/45 bg-[#F3EBE0] flex items-center justify-center shrink-0">
            <HardDrive className="w-4 h-4 text-[#9E1B24]" strokeWidth={1.6} />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
              IndexedDB HD Media Vault (`twd_media_db`)
            </p>
            <p className="text-xs sm:text-sm text-[#1E1614] font-medium tabular-nums mt-0.5">
              {usedLabel} used · {availableLabel} available
            </p>
            <p className="text-[11px] text-[#5C4F47] tabular-nums">
              {estimate ? estimate.vaultCount : 0} binary vault{' '}
              {estimate?.vaultCount === 1 ? 'file' : 'files'} ({vaultLabel}) ·
              Zero Base64 bloat in localStorage
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isChecking}
            onClick={() => void refreshEstimate()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#C59B27] ${
                isChecking ? 'animate-spin' : ''
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={isCleaning}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#9E1B24]/45 bg-[#FFFDF9] hover:bg-[#9E1B24] text-xs font-medium text-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer disabled:opacity-60"
          >
            {isCleaning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>Clear Unused Media</span>
          </button>
        </div>
      </div>

      {/* Quota Utilization Bar */}
      <div className="space-y-1">
        <div className="h-2 w-full bg-[#F3EBE0] border border-[#C59B27]/30 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              percent > 85 ? 'bg-[#9E1B24]' : 'bg-[#C59B27]'
            }`}
            style={{ width: `${Math.max(percent > 0 ? 2 : 0, percent)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#5C4F47] tabular-nums">
          <span>
            {estimate && estimate.quotaBytes > 0
              ? `${percent.toFixed(1)}% of ${formatBytesHuman(
                  estimate.quotaBytes
                )} browser storage quota`
              : 'Dynamic IndexedDB binary storage ready (up to 500 MB Hero / 100 MB Gallery videos)'}
          </span>
          <span>Raw Blob Streaming Active</span>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear Unused Vault Media?"
        description="This safely removes orphaned binary video and image blobs inside twd_media_db that are no longer referenced by any active Hero Slide, Venue, Vendor, Real Wedding, or Decor piece."
        confirmLabel="Clean Unused Media"
        tone="gold"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleCleanup()}
      />
    </div>
  );
}
