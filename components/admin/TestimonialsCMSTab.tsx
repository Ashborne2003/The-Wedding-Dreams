'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { ClientTestimonial, CMS_LIMITS, LOCATIONS } from '@/lib/twd-types';
import { isSafeMediaUrl, uploadImageToCloud } from '@/lib/cloud-media';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { AdminCardGridSkeleton } from '@/components/ui/LuxurySkeletons';

interface TestimonialsCMSTabProps {
  onNotify: (msg: string) => void;
}

const CURATED_PHOTOS = [
  {
    label: 'Royal Arch Couple',
    url: '/images/testimonial-couple-royal.jpg',
  },
  {
    label: 'Floral Garden Couple',
    url: '/images/testimonial-couple-floral.jpg',
  },
  {
    label: 'Palace Courtyard',
    url: '/images/why-heritage-experience.jpg',
  },
  {
    label: 'Lakeside Candlelit Dinner',
    url: '/images/why-intimate-devotion.jpg',
  },
  {
    label: 'Atelier Mandap Craft',
    url: '/images/why-atelier-control.jpg',
  },
  {
    label: 'Palace Arrival Protocol',
    url: '/images/why-vip-protocol.jpg',
  },
];

interface FormState {
  coupleName: string;
  weddingLocation: string;
  weddingType: string;
  rating: number;
  quote: string;
  photoUrl: string;
}

const EMPTY_FORM: FormState = {
  coupleName: '',
  weddingLocation: 'Udaipur Rajasthan',
  weddingType: '3-Day Palace Destination Wedding',
  rating: 5,
  quote: '',
  photoUrl: '/images/testimonial-couple-royal.jpg',
};

export function TestimonialsCMSTab({ onNotify }: TestimonialsCMSTabProps) {
  const {
    data,
    cloudStatus,
    addTestimonial,
    updateTestimonial,
    deleteTestimonial,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ClientTestimonial | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.testimonials;
    return data.testimonials.filter((item) =>
      `${item.coupleName} ${item.weddingLocation} ${item.weddingType} ${item.quote}`
        .toLowerCase()
        .includes(q)
    );
  }, [data.testimonials, searchQuery]);

  const atLimit = data.testimonials.length >= CMS_LIMITS.TESTIMONIALS;

  const openCreateModal = () => {
    if (atLimit) return;
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setPhotoStatus(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ClientTestimonial) => {
    setEditingId(item.id);
    setForm({
      coupleName: item.coupleName,
      weddingLocation: item.weddingLocation,
      weddingType: item.weddingType,
      rating: item.rating,
      quote: item.quote,
      photoUrl: item.photoUrl,
    });
    setFormError(null);
    setPhotoStatus(null);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setPhotoStatus(null);
    setPhotoUploading(true);
    try {
      const uploaded = await uploadImageToCloud(file, {
        folder: 'images/testimonials',
        optimizeOptions: { maxWidth: 800, maxHeight: 800, quality: 0.84 },
      });
      setForm((prev) => ({ ...prev, photoUrl: uploaded.url }));
      setPhotoStatus(uploaded.statusMessage);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Please select a valid image file (JPG, PNG, or WebP).'
      );
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.coupleName.trim().length < 2) {
      setFormError('Please enter the couple or family name.');
      return;
    }
    if (form.quote.trim().length < 20) {
      setFormError('Please enter a heartfelt quote (at least 20 characters).');
      return;
    }

    const payload: Omit<ClientTestimonial, 'id'> = {
      coupleName: form.coupleName.trim(),
      weddingLocation: form.weddingLocation.trim() || 'Delhi NCR',
      weddingType: form.weddingType.trim() || 'Luxury Indian Wedding',
      rating: Math.max(1, Math.min(5, Math.round(form.rating))),
      quote: form.quote.trim(),
      photoUrl:
        form.photoUrl.trim() || '/images/testimonial-couple-royal.jpg',
    };

    if (editingId) {
      updateTestimonial(editingId, payload);
      onNotify(`Updated testimonial for ${payload.coupleName} (live on Home).`);
    } else {
      const ok = addTestimonial(payload);
      if (ok) {
        onNotify(
          `Published testimonial for ${payload.coupleName} to live Home marquee.`
        );
      }
    }

    setModalOpen(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#C59B27]/30 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
              Words from Our Families · Live Marquee Sync
            </p>
            <div className="flex items-center gap-3 flex-wrap mt-1">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
                Testimonials CMS
              </h2>
              <span
                className={`px-2.5 py-0.5 text-[11px] font-medium border tabular-nums ${
                  atLimit
                    ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                    : 'border-[#C59B27]/50 bg-[#F3EBE0] text-[#1E1614]'
                }`}
              >
                {data.testimonials.length} / {CMS_LIMITS.TESTIMONIALS} Reviews
                Used
              </span>
            </div>
            <p className="text-xs text-[#5C4F47] mt-1 tabular-nums">
              Synced live with the Home page animated editorial marquee.
            </p>
          </div>

          <button
            type="button"
            disabled={atLimit}
            onClick={openCreateModal}
            className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4 text-[#F3DF99]" />
            <span>Add Family Testimonial</span>
          </button>
        </div>

        {atLimit && (
          <div className="flex items-center gap-2 px-3.5 py-2 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]">
            <AlertCircle className="w-4 h-4 text-[#9E1B24] shrink-0" />
            <span>
              Maximum {CMS_LIMITS.TESTIMONIALS} client testimonials reached to
              keep the Home marquee crisp and responsive. Edit or delete an
              existing review to add a new one.
            </span>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search couple name, city, or wedding review..."
            className="w-full h-10 pl-9 pr-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] placeholder:text-[#5C4F47]/65 focus:outline-none focus:border-[#9E1B24]"
          />
        </div>
        <span className="text-xs text-[#5C4F47] tabular-nums">
          Showing {filtered.length} of {data.testimonials.length} testimonials
        </span>
      </div>

      {/* Testimonials Grid */}
      {isFetchingCloud ? (
        <AdminCardGridSkeleton
          count={6}
          colsClass="grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
          variant="testimonial"
          label="Loading family testimonials"
        />
      ) : filtered.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-12 text-center space-y-3">
          <p className="font-serif text-2xl text-[#1E1614]">
            No testimonials found
          </p>
          <p className="text-xs text-[#5C4F47]">
            Clear your search or publish a new family testimonial to appear on
            the live homepage.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/55 transition-colors flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="relative w-14 h-14 shrink-0 overflow-hidden border border-[#C59B27]/45 bg-[#F3EBE0]">
                    <LuxuryImage
                      src={item.photoUrl}
                      alt={item.coupleName}
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < item.rating
                              ? 'text-[#C59B27] fill-[#C59B27]'
                              : 'text-[#C59B27]/25'
                          }`}
                        />
                      ))}
                    </div>
                    <h3 className="font-serif text-xl font-medium text-[#1E1614] leading-snug truncate">
                      {item.coupleName}
                    </h3>
                    <p className="text-[11px] text-[#5C4F47] flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#9E1B24] shrink-0" />
                      <span className="truncate">{item.weddingLocation}</span>
                    </p>
                  </div>
                </div>

                <p className="text-[11px] font-medium text-[#9E1B24] tracking-wide">
                  {item.weddingType}
                </p>

                <blockquote className="font-serif text-base text-[#1E1614] leading-relaxed line-clamp-4">
                  “{item.quote}”
                </blockquote>
              </div>

              <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/70 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Edit Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(item)}
                  className="inline-flex items-center gap-1 text-xs text-[#5C4F47] hover:text-[#9E1B24] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Testimonial Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-[70] bg-[#1E1614]/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FFFDF9] border border-[#C59B27]/55 p-6 sm:p-8 my-auto space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#C59B27]/30">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                  Live Storefront Sync
                </p>
                <h3 className="font-serif text-3xl text-[#1E1614] mt-0.5">
                  {editingId
                    ? 'Edit Family Testimonial'
                    : 'Publish New Testimonial'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close testimonial form"
                className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1.5">
                    Couple / Family Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.coupleName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        coupleName: e.target.value,
                      }))
                    }
                    placeholder="e.g., Ananya & Raghav Singhania"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1.5">
                    Wedding Destination *
                  </label>
                  <select
                    value={form.weddingLocation}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        weddingLocation: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1.5">
                    Wedding Type / Celebration Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.weddingType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        weddingType: e.target.value,
                      }))
                    }
                    placeholder="e.g., 3-Day Palace Destination Wedding"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1.5">
                    Star Rating
                  </label>
                  <div className="flex items-center gap-1.5 h-10">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, rating: n }))
                        }
                        aria-label={`Set rating to ${n} stars`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= form.rating
                              ? 'text-[#C59B27] fill-[#C59B27]'
                              : 'text-[#C59B27]/30'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs text-[#5C4F47] ml-2 tabular-nums">
                      {form.rating}.0 / 5.0
                    </span>
                  </div>
                </div>
              </div>

              {/* Couple Photo URL + Upload + Quick Curated Presets */}
              <div className="space-y-2.5 pt-2 border-t border-[#C59B27]/25">
                <label className="block text-xs font-medium text-[#1E1614]">
                  Couple / Celebration Photograph
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <div className="relative w-16 h-16 shrink-0 border border-[#C59B27]/45 bg-[#F3EBE0] overflow-hidden">
                    <LuxuryImage
                      src={form.photoUrl}
                      alt="Preview"
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={form.photoUrl.startsWith('data:image/') ? '' : form.photoUrl}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          if (!isSafeMediaUrl(nextVal)) {
                            setFormError(
                              'Please enter a valid https://, http://, or /images/ URL.'
                            );
                            return;
                          }
                          setFormError(null);
                          setPhotoStatus(null);
                          setForm((prev) => ({
                            ...prev,
                            photoUrl: nextVal,
                          }));
                        }}
                        placeholder="/images/testimonial-couple-royal.jpg or https://..."
                        className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                      <label className="h-9 px-3 border border-[#C59B27]/50 bg-[#F3EBE0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        {photoUploading ? (
                          <Loader2 className="w-3.5 h-3.5 text-[#9E1B24] animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#9E1B24]" />
                        )}
                        <span>{photoUploading ? 'Uploading...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={photoUploading}
                          onChange={(e) => void handlePhotoUpload(e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {photoStatus && (
                      <p className="text-[11px] text-[#1E1614] font-medium">
                        {photoStatus}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {CURATED_PHOTOS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              photoUrl: preset.url,
                            }))
                          }
                          className={`px-2 py-1 text-[10px] border transition-colors cursor-pointer ${
                            form.photoUrl === preset.url
                              ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                              : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#5C4F47] hover:border-[#9E1B24]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1E1614] mb-1.5">
                  Client Review Quote *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.quote}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, quote: e.target.value }))
                  }
                  placeholder="Write the family's heartfelt words about their celebration..."
                  className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-[#9E1B24]">{formError}</p>
              )}

              <div className="pt-4 border-t border-[#C59B27]/30 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#F3DF99]" />
                  <span>
                    {editingId ? 'Save Changes' : 'Publish Testimonial'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Family Testimonial?"
        description={`Remove "${pendingDelete?.coupleName ?? ''}" from the live Home page testimonial marquee?`}
        confirmLabel="Delete Review"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteTestimonial(pendingDelete.id);
            onNotify(
              `Deleted testimonial from ${pendingDelete.coupleName}.`
            );
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
