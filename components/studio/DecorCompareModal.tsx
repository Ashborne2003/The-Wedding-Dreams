'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Columns2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DecorStudioState,
  getPresetMetaById,
} from '@/lib/decorStudioTypes';
import { getDecorStateSpecsSummary } from '@/lib/decorPresentationCard';

export interface SavedDecorLook {
  id: string;
  label: string;
  thumbnailDataUrl: string;
  state: DecorStudioState;
  savedAt: string;
}

interface DecorCompareModalProps {
  open: boolean;
  looks: SavedDecorLook[];
  onClose: () => void;
  onRestoreLook: (look: SavedDecorLook) => void;
}

export function DecorCompareModal({
  open,
  looks,
  onClose,
  onRestoreLook,
}: DecorCompareModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [lookAId, setLookAId] = useState<string>('');
  const [lookBId, setLookBId] = useState<string>('');
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'slider'>(
    'side-by-side'
  );
  const [sliderPercent, setSliderPercent] = useState<number>(50);

  // Sync default selections when modal opens
  useEffect(() => {
    if (!open || looks.length < 2) return;
    queueMicrotask(() => {
      setLookAId((prev) =>
        looks.some((l) => l.id === prev) ? prev : looks[0].id
      );
      setLookBId((prev) => {
        if (looks.some((l) => l.id === prev)) return prev;
        return looks[1]?.id ?? looks[0].id;
      });
    });
  }, [open, looks]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  const lookA = looks.find((l) => l.id === lookAId) ?? looks[0];
  const lookB = looks.find((l) => l.id === lookBId) ?? looks[1] ?? looks[0];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="compare-looks-title"
      className="twd-dialog m-auto w-[min(96vw,1080px)] max-h-[90vh] bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/65 rounded-2xl p-0 shadow-2xl overflow-hidden"
    >
      <div className="flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FFFDF9] border-b border-[#C59B27]/35 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#7A1620] font-semibold">
              Client Consultation Review
            </p>
            <h1
              id="compare-looks-title"
              className="font-serif text-2xl text-[#1E1614]"
            >
              Compare 2 Decor Looks
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#F3EBE0] p-1 border border-[#C59B27]/40">
              <button
                type="button"
                onClick={() => setCompareMode('side-by-side')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  compareMode === 'side-by-side'
                    ? 'bg-[#7A1620] text-[#FBF7F0]'
                    : 'text-[#5C4F47] hover:text-[#1E1614]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Side-by-Side</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('slider')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  compareMode === 'slider'
                    ? 'bg-[#7A1620] text-[#FBF7F0]'
                    : 'text-[#5C4F47] hover:text-[#1E1614]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Before / After Slider</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison dialog"
              className="w-9 h-9 rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#7A1620] flex items-center justify-center text-[#5C4F47] hover:text-[#7A1620] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Look Selectors */}
        {looks.length >= 2 && lookA && lookB ? (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="compare-look-a"
                  className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                >
                  Look A (Left / Before)
                </label>
                <select
                  id="compare-look-a"
                  value={lookA.id}
                  onChange={(e) => setLookAId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                >
                  {looks.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label} — {getPresetMetaById(l.state.preset).name} (
                      {l.state.lightingMode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="compare-look-b"
                  className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                >
                  Look B (Right / After)
                </label>
                <select
                  id="compare-look-b"
                  value={lookB.id}
                  onChange={(e) => setLookBId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                >
                  {looks.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label} — {getPresetMetaById(l.state.preset).name} (
                      {l.state.lightingMode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {compareMode === 'side-by-side' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { title: 'Look A', item: lookA },
                  { title: 'Look B', item: lookB },
                ].map(({ title, item }) => (
                  <div
                    key={`${title}-${item.id}`}
                    className="bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl overflow-hidden flex flex-col shadow-sm"
                  >
                    <div className="relative aspect-video bg-[#091022]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbnailDataUrl}
                        alt={`${item.label} preview`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1E1614]/82 border border-[#C59B27]/55 text-[10px] uppercase tracking-[0.14em] text-[#FBF7F0] font-medium">
                        {title}: {item.label}
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-serif text-lg text-[#1E1614]">
                          {getPresetMetaById(item.state.preset).name}
                        </p>
                        <p className="text-xs text-[#5C4F47] leading-relaxed">
                          {getDecorStateSpecsSummary(item.state)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreLook(item);
                          onClose();
                        }}
                        className="h-9 px-4 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Load {item.label} in 3D</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative w-full aspect-video max-h-[54vh] rounded-2xl overflow-hidden border border-[#C59B27]/55 bg-[#091022] select-none">
                  {/* Base: Look B */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lookB.thumbnailDataUrl}
                    alt={`${lookB.label} preview`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />

                  {/* Clipped Overlay: Look A */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{
                      clipPath: `inset(0 ${100 - sliderPercent}% 0 0)`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lookA.thumbnailDataUrl}
                      alt={`${lookA.label} preview`}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Divider Line */}
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#C59B27] shadow-[0_0_12px_rgba(197,155,39,0.9)]"
                    style={{ left: `${sliderPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#7A1620] border-2 border-[#C59B27] text-[#FBF7F0] flex items-center justify-center text-[10px] font-bold shadow-lg">
                      ↔
                    </div>
                  </div>

                  {/* Corner Badges */}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1E1614]/82 border border-[#C59B27]/50 text-[10px] uppercase tracking-[0.12em] text-[#FBF7F0]">
                    Before: {lookA.label}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#1E1614]/82 border border-[#C59B27]/50 text-[10px] uppercase tracking-[0.12em] text-[#FBF7F0]">
                    After: {lookB.label}
                  </span>
                </div>

                <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1E1614]">
                      Slide to wipe between {lookA.label} &amp; {lookB.label}
                    </span>
                    <span className="text-[#7A1620] font-semibold tabular-nums">
                      {sliderPercent}% / {100 - sliderPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPercent}
                    aria-label="Before and after comparison wipe"
                    onChange={(e) => setSliderPercent(Number(e.target.value))}
                    style={
                      {
                        '--slider-progress': `${sliderPercent}%`,
                      } as React.CSSProperties
                    }
                    className="twd-range-slider"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5C4F47]">
                    <span>
                      <strong className="text-[#1E1614]">{lookA.label}:</strong>{' '}
                      {getDecorStateSpecsSummary(lookA.state)}
                    </span>
                    <span>
                      <strong className="text-[#1E1614]">{lookB.label}:</strong>{' '}
                      {getDecorStateSpecsSummary(lookB.state)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-[#5C4F47]">
            Save at least 2 looks in the studio strip below to compare them.
          </div>
        )}
      </div>
    </dialog>
  );
}
