'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Film,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CELEBRATION_THEMES,
  CelebrationTheme,
  CMS_LIMITS,
  LOCATIONS,
  LocationName,
  MediaGalleryItem,
  RealWedding,
} from '@/lib/twd-types';
import { ImagePickerField } from '@/components/admin/ImagePickerField';
import { MediaGalleryManager } from '@/components/admin/MediaGalleryManager';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { AdminCardGridSkeleton } from '@/components/ui/LuxurySkeletons';

interface RealWeddingsCMSTabProps {
  onNotify: (msg: string) => void;
}

interface RealWeddingFormState {
  couple: string;
  title: string;
  location: LocationName;
  venueName: string;
  guestCount: string;
  theme: CelebrationTheme;
  season: string;
  investmentTier: string;
  summary: string;
  storyText: string;
  highlightsText: string;
  coverImage: string;
  mediaGallery: MediaGalleryItem[];
  isPublished: boolean;
}

const EMPTY_RW_FORM: RealWeddingFormState = {
  couple: '',
  title: '',
  location: 'Udaipur Rajasthan',
  venueName: '',
  guestCount: '320 Guests',
  theme: 'Royal Heritage',
  season: 'November · 3-Day Celebration',
  investmentTier: '₹2.4 Crore Production',
  summary: '',
  storyText: '',
  highlightsText:
    'Custom architectural lotus mandap\nCurated heirloom regional dining\nLive Sufi & acoustic evening',
  coverImage: '/images/hero-destination-palace.jpg',
  mediaGallery: [
    {
      id: 'rw-init-1',
      type: 'image',
      url: '/images/hero-destination-palace.jpg',
      caption: 'Palace Procession',
    },
    {
      id: 'rw-init-2',
      type: 'image',
      url: '/images/scenography-mandap.jpg',
      caption: 'Signature Mandap',
    },
  ],
  isPublished: true,
};

export function RealWeddingsCMSTab({ onNotify }: RealWeddingsCMSTabProps) {
  const {
    data,
    cloudStatus,
    addRealWedding,
    updateRealWedding,
    deleteRealWedding,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RealWeddingFormState>(EMPTY_RW_FORM);
  const [pendingDelete, setPendingDelete] = useState<RealWedding | null>(null);

  const atLimit = data.realWeddings.length >= CMS_LIMITS.REAL_WEDDINGS;

  const openCreate = () => {
    if (atLimit) return;
    setEditingId(null);
    setForm(EMPTY_RW_FORM);
    setDrawerOpen(true);
  };

  const openEdit = (rw: RealWedding) => {
    setEditingId(rw.id);
    const hydratedGallery: MediaGalleryItem[] =
      rw.mediaGallery && rw.mediaGallery.length > 0
        ? [...rw.mediaGallery]
        : (rw.galleryImages.length > 0 ? rw.galleryImages : [rw.coverImage]).map(
            (url, idx) => ({
              id: `rw-existing-${idx}`,
              type: 'image' as const,
              url,
              caption: `Gallery Frame 0${idx + 1}`,
            })
          );

    setForm({
      couple: rw.couple,
      title: rw.title,
      location: rw.location,
      venueName: rw.venueName,
      guestCount: rw.guestCount,
      theme: rw.theme,
      season: rw.season,
      investmentTier: rw.investmentTier,
      summary: rw.summary,
      storyText: rw.story.join('\n\n'),
      highlightsText: rw.highlights.join('\n'),
      coverImage: rw.coverImage,
      mediaGallery: hydratedGallery,
      isPublished: rw.isPublished !== false,
    });
    setDrawerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.couple.trim() || !form.title.trim()) return;

    const storyParagraphs = form.storyText
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const highlights = form.highlightsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    const cover =
      form.coverImage.trim() ||
      (form.mediaGallery.length > 0
        ? ''
        : '/images/hero-destination-palace.jpg');
    const photoUrls = form.mediaGallery
      .filter((m) => m.type === 'image' && m.url.trim())
      .map((m) => m.url.trim());

    const payload: Omit<RealWedding, 'id'> = {
      couple: form.couple.trim(),
      title: form.title.trim(),
      location: form.location,
      venueName: form.venueName.trim() || 'Private Heritage Estate',
      guestCount: form.guestCount.trim() || '300 Guests',
      theme: form.theme,
      season: form.season.trim() || 'Winter Celebration',
      investmentTier: form.investmentTier.trim() || '₹1.5 Crore Production',
      summary:
        form.summary.trim() ||
        'A bespoke multi-day Indian luxury celebration orchestrated by The Wedding Dreams®.',
      story:
        storyParagraphs.length > 0
          ? storyParagraphs
          : [
              form.summary.trim() ||
                'Crafted across three luminous evenings of architectural scenography and heartfelt hospitality.',
            ],
      highlights:
        highlights.length > 0
          ? highlights
          : ['End-to-end architectural scenography & guest hospitality'],
      coverImage: cover,
      galleryImages: photoUrls.length > 0 ? photoUrls : cover ? [cover] : [],
      mediaGallery: form.mediaGallery,
      isPublished: form.isPublished,
    };

    if (editingId) {
      updateRealWedding(editingId, payload);
      onNotify(`Updated Real Wedding story for "${payload.couple}" live.`);
    } else {
      const ok = addRealWedding(payload);
      if (ok) {
        onNotify(`Published Real Wedding story for "${payload.couple}" live.`);
      }
    }
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#C59B27]/30 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
              Editorial Monographs · Curated Portfolio
            </p>
            <div className="flex items-center gap-3 flex-wrap mt-1">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
                Real Weddings CMS
              </h2>
              <span
                className={`px-2.5 py-0.5 text-[11px] font-medium border tabular-nums ${
                  atLimit
                    ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                    : 'border-[#C59B27]/50 bg-[#F3EBE0] text-[#1E1614]'
                }`}
              >
                {data.realWeddings.length} / {CMS_LIMITS.REAL_WEDDINGS} Stories
                Used
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={atLimit}
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4 text-[#F3DF99]" />
            <span>Add Real Wedding Story</span>
          </button>
        </div>

        {atLimit && (
          <div className="flex items-center gap-2 px-3.5 py-2 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]">
            <AlertCircle className="w-4 h-4 text-[#9E1B24] shrink-0" />
            <span>
              Maximum {CMS_LIMITS.REAL_WEDDINGS} Real Wedding monographs reached
              to maintain curated editorial quality. Please edit or delete an
              existing story to publish a new one.
            </span>
          </div>
        )}
      </div>

      {/* Stories Grid */}
      {isFetchingCloud ? (
        <AdminCardGridSkeleton
          count={4}
          colsClass="grid-cols-1 md:grid-cols-2 gap-6"
          variant="monograph"
          label="Loading real wedding monographs"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.realWeddings.map((wedding) => (
          <article
            key={wedding.id}
            className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-[16/10] bg-[#F3EBE0] overflow-hidden">
                {(() => {
                  const firstVideo = wedding.mediaGallery?.find(
                    (m) => m.type === 'video' && m.url && !m.url.startsWith('idb://')
                  );
                  if (firstVideo) {
                    return (
                      <video
                        key={firstVideo.url}
                        src={firstVideo.url}
                        poster={wedding.coverImage || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        className="w-full h-full object-cover"
                      />
                    );
                  }
                  if (wedding.coverImage) {
                    return (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={wedding.coverImage}
                        alt={wedding.couple}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    );
                  }
                  return (
                    <div className="w-full h-full flex items-center justify-center bg-[#1E1614] text-[#F3DF99]">
                      <Film className="w-8 h-8" />
                    </div>
                  );
                })()}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1614]/60 via-transparent to-transparent" />
                {wedding.isPublished === false && (
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 bg-[#1E1614]/88 border border-[#C59B27]/65 text-[#F3DF99] text-[10px] font-semibold uppercase tracking-[0.12em]">
                    DRAFT
                  </span>
                )}
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#FFFDF9]">
                  <span className="text-[#F3DF99]">{wedding.location}</span>
                  <span className="tabular-nums inline-flex items-center gap-2">
                    <span>
                      {(wedding.mediaGallery?.length ??
                        wedding.galleryImages.length)}{' '}
                      frames
                    </span>
                    {wedding.mediaGallery?.some((m) => m.type === 'video') && (
                      <span className="px-1.5 py-0.5 bg-[#9E1B24] text-[#FFFDF9] text-[10px] inline-flex items-center gap-1">
                        <Film className="w-2.5 h-2.5" />
                        <span>Video</span>
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <p className="text-[11px] tracking-[0.1em] text-[#9E1B24] font-medium">
                  {wedding.theme} · {wedding.guestCount}
                </p>
                <h3 className="font-serif text-2xl text-[#1E1614]">
                  {wedding.couple}
                </h3>
                <p className="font-serif italic text-base text-[#5C4F47]">
                  “{wedding.title}”
                </p>
                <p className="text-xs text-[#5C4F47] leading-relaxed line-clamp-2">
                  {wedding.summary}
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#C59B27]/25 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#5C4F47] truncate">
                {wedding.venueName}
              </span>
              <div className="inline-flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextPub = wedding.isPublished === false;
                    updateRealWedding(wedding.id, { isPublished: nextPub });
                    onNotify(
                      nextPub
                        ? `Published "${wedding.couple}" album live.`
                        : `Moved "${wedding.couple}" album to Draft.`
                    );
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 border text-[11px] font-medium cursor-pointer transition-colors ${
                    wedding.isPublished === false
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-[#FBF7F0] border-[#C59B27]/45 text-[#5C4F47] hover:border-[#7A1620] hover:text-[#7A1620]'
                  }`}
                >
                  {wedding.isPublished === false ? (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>Publish</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>Draft</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(wedding)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(wedding)}
                  aria-label={`Delete ${wedding.couple}`}
                  className="inline-flex items-center justify-center p-1.5 border border-[#9E1B24]/35 text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
        </div>
      )}

      {/* Create / Edit Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[60] bg-[#1E1614]/50 backdrop-blur-xs flex justify-end"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#FFFDF9] border-l border-[#C59B27]/45 h-full overflow-y-auto flex flex-col"
            >
              <div className="sticky top-0 z-10 bg-[#F3EBE0] border-b border-[#C59B27]/35 px-6 py-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.12em] text-[#9E1B24] uppercase font-medium">
                    Real Weddings Monograph Editor
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    {editingId
                      ? 'Edit Real Wedding Story'
                      : 'Publish Real Wedding Story'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="w-9 h-9 flex items-center justify-center border border-[#C59B27]/45 bg-[#FFFDF9] text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-5 flex-1">
                <ImagePickerField
                  label="Editorial Cover Photo"
                  value={form.coverImage}
                  onChange={(url) =>
                    setForm((prev) => ({ ...prev, coverImage: url }))
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Couple Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.couple}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, couple: e.target.value }))
                      }
                      placeholder="e.g., Ananya & Devansh"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Editorial Story Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="e.g., Twilight Vows Over Still Waters"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Location
                    </label>
                    <select
                      value={form.location}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          location: e.target.value as LocationName,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    >
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Theme
                    </label>
                    <select
                      value={form.theme}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          theme: e.target.value as CelebrationTheme,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    >
                      {CELEBRATION_THEMES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Venue Name
                    </label>
                    <input
                      type="text"
                      value={form.venueName}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          venueName: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Guest Count
                    </label>
                    <input
                      type="text"
                      value={form.guestCount}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          guestCount: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Season / Format
                    </label>
                    <input
                      type="text"
                      value={form.season}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, season: e.target.value }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Production Scale
                    </label>
                    <input
                      type="text"
                      value={form.investmentTier}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          investmentTier: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Event Summary
                  </label>
                  <textarea
                    rows={3}
                    value={form.summary}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, summary: e.target.value }))
                    }
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Full Monograph Narrative (one paragraph per line)
                  </label>
                  <textarea
                    rows={4}
                    value={form.storyText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        storyText: e.target.value,
                      }))
                    }
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Production Highlights (one bullet per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.highlightsText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        highlightsText: e.target.value,
                      }))
                    }
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                  />
                </div>

                {/* Mixed Photo & Wedding Film Gallery Manager (100 MB max / 30s rec) */}
                <MediaGalleryManager
                  label="Real Wedding Photo & Highlight Film Gallery"
                  items={form.mediaGallery}
                  onChange={(next) =>
                    setForm((prev) => ({ ...prev, mediaGallery: next }))
                  }
                  coverUrl={form.coverImage}
                  onSetCover={(url) =>
                    setForm((prev) => ({ ...prev, coverImage: url }))
                  }
                  fallbackPoster={
                    form.coverImage || '/images/hero-destination-palace.jpg'
                  }
                  onNotify={onNotify}
                />

                <label className="flex items-center justify-between gap-3 p-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs cursor-pointer">
                  <span>
                    <strong className="text-[#1E1614]">Visibility:</strong>{' '}
                    <span className="text-[#5C4F47]">
                      {form.isPublished
                        ? 'Published — visible on public Real Weddings page'
                        : 'Draft — hidden from public website'}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isPublished: e.target.checked,
                      }))
                    }
                    className="twd-switch-input"
                  />
                </label>

                <div className="pt-4 border-t border-[#C59B27]/30 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="px-4 py-2.5 border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide cursor-pointer"
                  >
                    {editingId
                      ? 'Save Story Changes'
                      : 'Publish Story Live'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete "${pendingDelete?.couple || ''}" Story?`}
        description="This Real Wedding monograph will be removed immediately from the public Real Weddings showcase."
        confirmLabel="Delete Story"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteRealWedding(pendingDelete.id);
            onNotify(`Deleted Real Wedding story for "${pendingDelete.couple}".`);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
