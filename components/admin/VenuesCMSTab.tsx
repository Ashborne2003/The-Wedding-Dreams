'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Film,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CELEBRATION_THEMES,
  CelebrationTheme,
  LOCATIONS,
  LocationName,
  MediaGalleryItem,
  VENUE_CATEGORIES,
  Venue,
  VenueCategory,
} from '@/lib/twd-types';
import { ImagePickerField } from '@/components/admin/ImagePickerField';
import { MediaGalleryManager } from '@/components/admin/MediaGalleryManager';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { CategoryManagerModal } from '@/components/admin/CategoryManagerModal';
import { Pagination } from '@/components/ui/Pagination';

const ADMIN_ITEMS_PER_PAGE = 10;
import {
  AdminTableSkeleton,
  SkeletonBar,
} from '@/components/ui/LuxurySkeletons';

interface VenuesCMSTabProps {
  onNotify: (msg: string) => void;
  canDelete?: boolean;
}

interface VenueFormState {
  name: string;
  category: VenueCategory;
  location: LocationName;
  guestCapacity: string;
  minGuests: number;
  maxGuests: number;
  startingPrice: number;
  rating: number;
  featured: boolean;
  themes: CelebrationTheme[];
  amenitiesText: string;
  description: string;
  imageUrl: string;
  mediaGallery: MediaGalleryItem[];
}

const EMPTY_VENUE_FORM: VenueFormState = {
  name: '',
  category: VENUE_CATEGORIES[0],
  location: LOCATIONS[0],
  guestCapacity: '250 - 800 Guests',
  minGuests: 250,
  maxGuests: 800,
  startingPrice: 28,
  rating: 4.9,
  featured: true,
  themes: ['Royal Heritage', 'Pastel Floral'],
  amenitiesText:
    'Private Bridal Suite, Valet Parking, Architectural Rigging Ready, Heritage Lawns',
  description: '',
  imageUrl: '/images/hero-destination-palace.jpg',
  mediaGallery: [],
};

export function VenuesCMSTab({
  onNotify,
  canDelete = true,
}: VenuesCMSTabProps) {
  const {
    data,
    cloudStatus,
    venueCategories,
    addVenue,
    updateVenue,
    deleteVenue,
    toggleVenueFeatured,
    toggleVenuePublished,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [showCustomTheme, setShowCustomTheme] = useState(false);
  const [customThemeInput, setCustomThemeInput] = useState('');

  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Slide-over Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVenueId, setEditingVenueId] = useState<string | null>(null);
  const [form, setForm] = useState<VenueFormState>(EMPTY_VENUE_FORM);

  // Delete & Unpublish Confirmation State
  const [pendingDelete, setPendingDelete] = useState<Venue | null>(null);
  const [pendingUnpublish, setPendingUnpublish] = useState<Venue | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, locationFilter, categoryFilter]);

  const filteredVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.venues.filter((v) => {
      if (locationFilter && v.location !== locationFilter) return false;
      if (categoryFilter && v.category !== categoryFilter) return false;
      if (q) {
        const hay = `${v.id} ${v.name} ${v.location} ${v.category} ${v.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.venues, search, locationFilter, categoryFilter]);

  const paginatedVenues = useMemo(() => {
    const start = (currentPage - 1) * ADMIN_ITEMS_PER_PAGE;
    return filteredVenues.slice(start, start + ADMIN_ITEMS_PER_PAGE);
  }, [filteredVenues, currentPage]);

  const openCreateDrawer = () => {
    setEditingVenueId(null);
    setForm(EMPTY_VENUE_FORM);
    setDrawerOpen(true);
  };

  const openEditDrawer = (venue: Venue) => {
    setEditingVenueId(venue.id);
    setForm({
      name: venue.name,
      category: venue.category,
      location: venue.location,
      guestCapacity: venue.guestCapacity,
      minGuests: venue.minGuests,
      maxGuests: venue.maxGuests,
      startingPrice: venue.startingPrice,
      rating: venue.rating,
      featured: venue.featured,
      themes: venue.themes.length > 0 ? venue.themes : ['Royal Heritage'],
      amenitiesText: venue.amenities.join(', '),
      description: venue.description,
      imageUrl: venue.imageUrl,
      mediaGallery: venue.mediaGallery ? [...venue.mediaGallery] : [],
    });
    setDrawerOpen(true);
  };

  const toggleTheme = (theme: CelebrationTheme) => {
    setForm((prev) => {
      const exists = prev.themes.includes(theme);
      if (exists && prev.themes.length === 1) return prev;
      return {
        ...prev,
        themes: exists
          ? prev.themes.filter((t) => t !== theme)
          : [...prev.themes, theme],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const amenities = form.amenitiesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const resolvedCategory =
      form.category === '__other__'
        ? customCategory.trim() || venueCategories[0] || 'Luxury Wedding farmhouses'
        : form.category;
    const resolvedLocation =
      form.location === '__other__'
        ? customLocation.trim() || 'Delhi NCR'
        : form.location;

    const payload: Omit<Venue, 'id'> = {
      name: form.name.trim(),
      category: resolvedCategory,
      location: resolvedLocation,
      guestCapacity:
        form.guestCapacity.trim() ||
        `${form.minGuests} - ${form.maxGuests} Guests`,
      minGuests: Math.max(10, Number(form.minGuests) || 100),
      maxGuests: Math.max(20, Number(form.maxGuests) || 500),
      startingPrice: Math.max(1, Number(form.startingPrice) || 20),
      rating: Math.min(5, Math.max(1, Number(form.rating) || 4.8)),
      featured: form.featured,
      themes: form.themes,
      amenities:
        amenities.length > 0
          ? amenities
          : ['Private Bridal Suite', 'Dedicated Valet Parking'],
      description:
        form.description.trim() ||
        'Bespoke luxury wedding destination curated by The Wedding Dreams®.',
      imageUrl:
        form.imageUrl.trim() ||
        (form.mediaGallery.length > 0
          ? ''
          : '/images/hero-destination-palace.jpg'),
      mediaGallery: form.mediaGallery,
    };

    if (editingVenueId) {
      updateVenue(editingVenueId, payload);
      onNotify(`Updated venue "${payload.name}" live across the website.`);
    } else {
      addVenue(payload);
      onNotify(`Published new venue "${payload.name}" to the storefront.`);
    }
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Property Portfolio · {data.venues.length} Venues Live
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Venues CMS
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCategoryManagerOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#C59B27]/50 bg-[#FFFDF9] hover:bg-[#F3EBE0] text-[#1E1614] text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap"
          >
            <Tag className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Manage Categories</span>
          </button>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#F3DF99]" />
            <span>Add New Venue</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Listing ID, venue name, city, or keyword..."
            className="w-full h-10 pl-9 pr-3 bg-[#FBF7F0] border border-[#C59B27]/30 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
          />
        </div>

        <div className="md:col-span-3 relative">
          <select
            aria-label="Filter venues by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full h-10 appearance-none pl-3 pr-8 bg-[#FBF7F0] border border-[#C59B27]/30 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer truncate"
          >
            <option value="">All 22 Locations</option>
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="md:col-span-4 relative">
          <select
            aria-label="Filter venues by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full h-10 appearance-none pl-3 pr-8 bg-[#FBF7F0] border border-[#C59B27]/30 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer truncate"
          >
            <option value="">All {venueCategories.length} Venue Categories</option>
            {venueCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Results Summary */}
      {isFetchingCloud ? (
        <SkeletonBar className="h-4 w-72" />
      ) : (
        <p className="text-xs text-[#5C4F47] tabular-nums">
          Showing <strong className="text-[#1E1614]">{filteredVenues.length}</strong>{' '}
          of {data.venues.length} properties · Starred venues appear immediately in
          the Home Page Horizontal Showcase.
        </p>
      )}

      {/* Venues Table */}
      {isFetchingCloud ? (
        <AdminTableSkeleton
          columns={[
            { label: 'Property' },
            { label: 'Category' },
            { label: 'Location' },
            { label: 'Capacity' },
            { label: 'Starting' },
            { label: 'Actions', align: 'right' },
          ]}
          rows={6}
          hasThumbnail
          label="Loading venues CMS table"
        />
      ) : (
        <div className="overflow-x-auto bg-[#FFFDF9] border border-[#C59B27]/35">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F3EBE0] border-b border-[#C59B27]/30 text-[#1E1614]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Property</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Location</th>
                <th className="py-3.5 px-4 font-semibold">Capacity</th>
                <th className="py-3.5 px-4 font-semibold">Starting</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C59B27]/20">
            {paginatedVenues.map((venue) => (
              <tr
                key={venue.id}
                className="hover:bg-[#FBF7F0] transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3 min-w-[210px]">
                    <div className="w-12 h-9 bg-[#F3EBE0] border border-[#C59B27]/30 overflow-hidden shrink-0 flex items-center justify-center">
                      {venue.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={venue.imageUrl}
                          alt={venue.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Film className="w-4 h-4 text-[#9E1B24]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#1E1614] truncate max-w-[230px] flex items-center gap-1.5">
                        <span className="truncate">{venue.name}</span>
                        {venue.isPublished === false && (
                          <span className="shrink-0 px-1.5 py-0.5 bg-[#9E1B24]/10 border border-[#9E1B24]/30 text-[10px] font-medium text-[#9E1B24]">
                            Delisted
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-[#5C4F47]/80 font-mono truncate max-w-[230px]">
                        ID: {venue.id}
                      </p>
                      <p className="text-[11px] text-[#5C4F47] tabular-nums flex items-center gap-1.5">
                        <span>Rating {venue.rating.toFixed(1)}</span>
                        {venue.mediaGallery &&
                          venue.mediaGallery.some((m) => m.type === 'video') && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#9E1B24]/10 text-[#9E1B24] text-[10px] font-medium">
                              <Film className="w-2.5 h-2.5" />
                              <span>Video</span>
                            </span>
                          )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-[#5C4F47]">{venue.category}</td>
                <td className="py-3 px-4 text-[#5C4F47]">{venue.location}</td>
                <td className="py-3 px-4 text-[#5C4F47] tabular-nums">
                  {venue.guestCapacity}
                </td>
                <td className="py-3 px-4 text-[#9E1B24] font-medium tabular-nums">
                  ₹{venue.startingPrice}L
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleVenueFeatured(venue.id);
                        onNotify(
                          venue.featured
                            ? `Removed "${venue.name}" from Home Featured Showcase.`
                            : `Marked "${venue.name}" as Featured on Home.`
                        );
                      }}
                      title="Toggle Home Featured Showcase"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 border cursor-pointer ${
                        venue.featured
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614] font-medium'
                          : 'border-[#C59B27]/30 text-[#5C4F47] hover:text-[#1E1614]'
                      }`}
                    >
                      <Star
                        className={`w-3 h-3 ${
                          venue.featured ? 'text-[#C59B27] fill-[#C59B27]' : ''
                        }`}
                      />
                      <span>{venue.featured ? 'Featured' : 'Standard'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditDrawer(venue)}
                      aria-label={`Edit ${venue.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingUnpublish(venue)}
                      aria-label={
                        venue.isPublished === false
                          ? `Republish ${venue.name}`
                          : `Unpublish ${venue.name}`
                      }
                      title={
                        venue.isPublished === false
                          ? 'Republish to Public Directory'
                          : 'Hide / Unpublish (Delist)'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 border cursor-pointer ${
                        venue.isPublished === false
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614]'
                          : 'border-[#C59B27]/40 bg-[#FFFDF9] text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                      }`}
                    >
                      {venue.isPublished === false ? (
                        <>
                          <Eye className="w-3 h-3 text-[#9E1B24]" />
                          <span>Republish</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Unpublish</span>
                        </>
                      )}
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(venue)}
                        aria-label={`Delete ${venue.name}`}
                        className="inline-flex items-center justify-center p-1.5 border border-[#9E1B24]/35 text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          currentPage={currentPage}
          totalItems={filteredVenues.length}
          itemsPerPage={ADMIN_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          itemLabel="Venues"
          compact
        />
      </div>
      )}

      {/* Create / Edit Venue Slide-Over Drawer */}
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
                    Venues CMS Editor
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    {editingVenueId ? 'Edit Venue Listing' : 'Add New Venue'}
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
                  label="Venue Hero Photography"
                  value={form.imageUrl}
                  onChange={(url) =>
                    setForm((prev) => ({ ...prev, imageUrl: url }))
                  }
                  fallbackImage="/images/hero-destination-palace.jpg"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Venue Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="e.g., Suryagarh Heritage Bastion"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Venue Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          category: e.target.value as VenueCategory,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    >
                      {venueCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      {form.category &&
                      form.category !== '__other__' &&
                      !venueCategories.includes(form.category) ? (
                        <option value={form.category}>{form.category}</option>
                      ) : null}
                      <option value="__other__">Other (Specify)</option>
                    </select>
                    {form.category === '__other__' ? (
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Specify custom venue category..."
                        className="mt-2 w-full h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Location (Pan-India) *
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
                      {form.location &&
                      form.location !== '__other__' &&
                      !(LOCATIONS as readonly string[]).includes(form.location) ? (
                        <option value={form.location}>{form.location}</option>
                      ) : null}
                      <option value="__other__">Other (Specify)</option>
                    </select>
                    {form.location === '__other__' ? (
                      <input
                        type="text"
                        value={customLocation}
                        onChange={(e) => setCustomLocation(e.target.value)}
                        placeholder="Specify custom city / region (e.g., Goa, Mumbai)..."
                        className="mt-2 w-full h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Starting Price (₹ Lakhs) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={0.5}
                      required
                      value={form.startingPrice}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          startingPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Guest Capacity Label
                    </label>
                    <input
                      type="text"
                      value={form.guestCapacity}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          guestCapacity: e.target.value,
                        }))
                      }
                      placeholder="e.g., 250 - 900 Guests"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Min Guests
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={form.minGuests}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          minGuests: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Max Guests
                    </label>
                    <input
                      type="number"
                      min={20}
                      value={form.maxGuests}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          maxGuests: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Rating (1.0 – 5.0)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={form.rating}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          rating: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums"
                    />
                  </div>

                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#1E1614] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            featured: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#9E1B24]"
                      />
                      <span>Feature on Home Horizontal Showcase</span>
                    </label>
                  </div>
                </div>

                {/* Themes Multi-Select */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#1E1614]">
                    Ideal Celebration Aesthetics
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ...CELEBRATION_THEMES,
                      ...form.themes.filter(
                        (t) => !(CELEBRATION_THEMES as readonly string[]).includes(t)
                      ),
                    ].map((theme) => {
                      const active = form.themes.includes(theme);
                      return (
                        <button
                          key={theme}
                          type="button"
                          onClick={() => toggleTheme(theme)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                              : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          <span>{theme}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowCustomTheme((v) => !v)}
                      className="px-3 py-1.5 text-xs border border-dashed border-[#C59B27] bg-[#FBF7F0] text-[#7A1620] hover:bg-[#F3EBE0] transition-colors cursor-pointer"
                    >
                      + Other (Specify)
                    </button>
                  </div>
                  {showCustomTheme ? (
                    <div className="flex gap-2 pt-1 max-w-sm">
                      <input
                        type="text"
                        value={customThemeInput}
                        onChange={(e) => setCustomThemeInput(e.target.value)}
                        placeholder="Specify custom aesthetic / theme..."
                        className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = customThemeInput.trim();
                          if (!clean) return;
                          if (!form.themes.includes(clean)) {
                            setForm((prev) => ({
                              ...prev,
                              themes: [...prev.themes, clean],
                            }));
                          }
                          setCustomThemeInput('');
                          setShowCustomTheme(false);
                        }}
                        className="px-3 h-9 bg-[#9E1B24] text-[#FFFDF9] text-xs font-medium hover:bg-[#82151D] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Amenities */}
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Amenities (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.amenitiesText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        amenitiesText: e.target.value,
                      }))
                    }
                    placeholder="Private Bridal Suite, Valet Parking, Poolside Lawn..."
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Editorial Description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Describe architectural character, hospitality capabilities, and celebration atmosphere..."
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                {/* Mixed Photo + Video Gallery Manager (100 MB max / 30s rec) */}
                <MediaGalleryManager
                  label="Venue Photo & Video Walkthrough Gallery"
                  items={form.mediaGallery}
                  onChange={(next) =>
                    setForm((prev) => ({ ...prev, mediaGallery: next }))
                  }
                  coverUrl={form.imageUrl}
                  onSetCover={(url) =>
                    setForm((prev) => ({ ...prev, imageUrl: url }))
                  }
                  fallbackPoster={
                    form.imageUrl || '/images/hero-destination-palace.jpg'
                  }
                  onNotify={onNotify}
                />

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
                    {editingVenueId
                      ? 'Save Venue Changes'
                      : 'Publish Venue Live'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingUnpublish)}
        title={
          pendingUnpublish?.isPublished === false
            ? `Republish "${pendingUnpublish?.name || ''}"?`
            : `Unpublish / Delist "${pendingUnpublish?.name || ''}"?`
        }
        description={
          pendingUnpublish?.isPublished === false
            ? 'This venue will immediately reappear on the public directory and homepage.'
            : 'This venue will be hidden from the public website immediately while preserving the record in Admin.'
        }
        confirmLabel={
          pendingUnpublish?.isPublished === false
            ? 'Republish Venue'
            : 'Unpublish Venue'
        }
        onCancel={() => setPendingUnpublish(null)}
        onConfirm={() => {
          if (pendingUnpublish) {
            const wasDelisted = pendingUnpublish.isPublished === false;
            toggleVenuePublished(pendingUnpublish.id);
            onNotify(
              wasDelisted
                ? `Republished "${pendingUnpublish.name}" to the public directory.`
                : `Unpublished "${pendingUnpublish.name}" from the public directory.`
            );
            setPendingUnpublish(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete "${pendingDelete?.name || ''}"?`}
        description="This venue will be permanently removed from the public directory and Home showcase."
        confirmLabel="Delete Venue"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteVenue(pendingDelete.id);
            onNotify(`Deleted venue "${pendingDelete.name}".`);
            setPendingDelete(null);
          }
        }}
      />

      <CategoryManagerModal
        isOpen={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        type="venue"
      />
    </div>
  );
}
