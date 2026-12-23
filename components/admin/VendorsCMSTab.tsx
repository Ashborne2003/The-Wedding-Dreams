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
  LOCATIONS,
  LocationName,
  MediaGalleryItem,
  VENDOR_CATEGORIES,
  VENDOR_SUBCATEGORIES,
  Vendor,
  VendorCategory,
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

interface VendorsCMSTabProps {
  onNotify: (msg: string) => void;
  canDelete?: boolean;
}

interface VendorFormState {
  name: string;
  category: VendorCategory;
  subCategories: string[];
  location: LocationName;
  startingPrice: number;
  priceUnit: string;
  rating: number;
  experienceYears: number;
  featured: boolean;
  specialtiesText: string;
  highlightsText: string;
  description: string;
  imageUrl: string;
  mediaGallery: MediaGalleryItem[];
}

const EMPTY_VENDOR_FORM: VendorFormState = {
  name: '',
  category: VENDOR_CATEGORIES[0],
  subCategories: [VENDOR_SUBCATEGORIES[VENDOR_CATEGORIES[0]][0]],
  location: LOCATIONS[0],
  startingPrice: 150000,
  priceUnit: 'per celebration',
  rating: 4.9,
  experienceYears: 10,
  featured: true,
  specialtiesText: 'Luxury Indian Weddings, Destination Travel, Custom Curation',
  highlightsText: 'Verified Studio Partner, 150+ Celebrations, White-Glove Team',
  description: '',
  imageUrl: '/images/scenography-chandeliers.jpg',
  mediaGallery: [],
};

export function VendorsCMSTab({
  onNotify,
  canDelete = true,
}: VendorsCMSTabProps) {
  const {
    data,
    cloudStatus,
    vendorCategories,
    addVendor,
    updateVendor,
    deleteVendor,
    toggleVendorFeatured,
    toggleVendorPublished,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [showCustomSub, setShowCustomSub] = useState(false);
  const [customSubInput, setCustomSubInput] = useState('');

  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Slide-over Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [form, setForm] = useState<VendorFormState>(EMPTY_VENDOR_FORM);

  // Delete & Unpublish Confirmation
  const [pendingDelete, setPendingDelete] = useState<Vendor | null>(null);
  const [pendingUnpublish, setPendingUnpublish] = useState<Vendor | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, locationFilter, categoryFilter]);

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.vendors.filter((v) => {
      if (locationFilter && v.location !== locationFilter) return false;
      if (categoryFilter && v.category !== categoryFilter) return false;
      if (q) {
        const hay =
          `${v.id} ${v.name} ${v.category} ${v.subCategories.join(' ')} ${v.location} ${v.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.vendors, search, locationFilter, categoryFilter]);

  const paginatedVendors = useMemo(() => {
    const start = (currentPage - 1) * ADMIN_ITEMS_PER_PAGE;
    return filteredVendors.slice(start, start + ADMIN_ITEMS_PER_PAGE);
  }, [filteredVendors, currentPage]);

  const openCreateDrawer = () => {
    setEditingVendorId(null);
    setForm(EMPTY_VENDOR_FORM);
    setDrawerOpen(true);
  };

  const openEditDrawer = (vendor: Vendor) => {
    setEditingVendorId(vendor.id);
    setForm({
      name: vendor.name,
      category: vendor.category,
      subCategories:
        vendor.subCategories.length > 0
          ? vendor.subCategories
          : [
              ((VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[
                vendor.category
              ]?.[0] ?? vendor.category),
            ],
      location: vendor.location,
      startingPrice: vendor.startingPrice,
      priceUnit: vendor.priceUnit,
      rating: vendor.rating,
      experienceYears: vendor.experienceYears,
      featured: vendor.featured,
      specialtiesText: vendor.specialties.join(', '),
      highlightsText: vendor.portfolioHighlights.join(', '),
      description: vendor.description,
      imageUrl: vendor.imageUrl,
      mediaGallery: vendor.mediaGallery ? [...vendor.mediaGallery] : [],
    });
    setDrawerOpen(true);
  };

  const handleCategoryChange = (nextCat: VendorCategory) => {
    const subsForCat =
      (VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[nextCat] ??
      [];
    setForm((prev) => ({
      ...prev,
      category: nextCat,
      subCategories: subsForCat.length > 0 ? [subsForCat[0]] : [nextCat],
    }));
  };

  const toggleSubCategory = (sub: string) => {
    setForm((prev) => {
      const exists = prev.subCategories.includes(sub);
      if (exists && prev.subCategories.length === 1) return prev;
      return {
        ...prev,
        subCategories: exists
          ? prev.subCategories.filter((s) => s !== sub)
          : [...prev.subCategories, sub],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const specialties = form.specialtiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const highlights = form.highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const resolvedCategory =
      form.category === '__other__'
        ? customCategory.trim() || vendorCategories[0] || 'Decorator'
        : form.category;
    const resolvedLocation =
      form.location === '__other__'
        ? customLocation.trim() || 'Delhi NCR'
        : form.location;

    const payload: Omit<Vendor, 'id'> = {
      name: form.name.trim(),
      category: resolvedCategory,
      subCategories:
        form.subCategories.length > 0
          ? form.subCategories
          : [
              ((VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[
                resolvedCategory
              ]?.[0] ?? resolvedCategory),
            ],
      location: resolvedLocation,
      startingPrice: Math.max(500, Number(form.startingPrice) || 50000),
      priceUnit: form.priceUnit.trim() || 'per celebration',
      rating: Math.min(5, Math.max(1, Number(form.rating) || 4.9)),
      experienceYears: Math.max(1, Number(form.experienceYears) || 5),
      featured: form.featured,
      specialties:
        specialties.length > 0 ? specialties : ['Luxury Indian Weddings'],
      portfolioHighlights:
        highlights.length > 0 ? highlights : ['Verified Studio Partner'],
      description:
        form.description.trim() ||
        'Empaneled luxury wedding artisan curated by The Wedding Dreams®.',
      imageUrl:
        form.imageUrl.trim() ||
        (form.mediaGallery.length > 0
          ? ''
          : '/images/scenography-chandeliers.jpg'),
      mediaGallery: form.mediaGallery,
    };

    if (editingVendorId) {
      updateVendor(editingVendorId, payload);
      onNotify(`Updated vendor "${payload.name}" live across the storefront.`);
    } else {
      addVendor(payload);
      onNotify(`Published new vendor "${payload.name}" under ${payload.category}.`);
    }
    setDrawerOpen(false);
  };

  const currentCategorySubs =
    (VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[
      form.category
    ] ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            14-Category Artisan Guild · {data.vendors.length} Specialists Live
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Vendors CMS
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
            <span>Add New Vendor</span>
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
            placeholder="Search by Listing ID, vendor name, sub-category, city..."
            className="w-full h-10 pl-9 pr-3 bg-[#FBF7F0] border border-[#C59B27]/30 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
          />
        </div>

        <div className="md:col-span-3 relative">
          <select
            aria-label="Filter vendors by location"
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
            aria-label="Filter vendors by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full h-10 appearance-none pl-3 pr-8 bg-[#FBF7F0] border border-[#C59B27]/30 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer truncate"
          >
            <option value="">All {vendorCategories.length} Vendor Categories</option>
            {vendorCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {isFetchingCloud ? (
        <SkeletonBar className="h-4 w-64" />
      ) : (
        <p className="text-xs text-[#5C4F47] tabular-nums">
          Showing <strong className="text-[#1E1614]">{filteredVendors.length}</strong>{' '}
          of {data.vendors.length} empaneled specialists.
        </p>
      )}

      {/* Vendors Table */}
      {isFetchingCloud ? (
        <AdminTableSkeleton
          columns={[
            { label: 'Artisan / Studio' },
            { label: 'Category & Tags' },
            { label: 'Location' },
            { label: 'Starting Rate' },
            { label: 'Actions', align: 'right' },
          ]}
          rows={6}
          hasThumbnail
          label="Loading vendors CMS table"
        />
      ) : (
        <div className="overflow-x-auto bg-[#FFFDF9] border border-[#C59B27]/35">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F3EBE0] border-b border-[#C59B27]/30 text-[#1E1614]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Artisan / Studio</th>
                <th className="py-3.5 px-4 font-semibold">Category &amp; Tags</th>
                <th className="py-3.5 px-4 font-semibold">Location</th>
                <th className="py-3.5 px-4 font-semibold">Starting Rate</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C59B27]/20">
            {paginatedVendors.map((vendor) => (
              <tr
                key={vendor.id}
                className="hover:bg-[#FBF7F0] transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3 min-w-[210px]">
                    <div className="w-12 h-9 bg-[#F3EBE0] border border-[#C59B27]/30 overflow-hidden shrink-0 flex items-center justify-center">
                      {vendor.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={vendor.imageUrl}
                          alt={vendor.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Film className="w-4 h-4 text-[#9E1B24]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#1E1614] truncate max-w-[220px] flex items-center gap-1.5">
                        <span className="truncate">{vendor.name}</span>
                        {vendor.isPublished === false && (
                          <span className="shrink-0 px-1.5 py-0.5 bg-[#9E1B24]/10 border border-[#9E1B24]/30 text-[10px] font-medium text-[#9E1B24]">
                            Delisted
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-[#5C4F47]/80 font-mono truncate max-w-[220px]">
                        ID: {vendor.id}
                      </p>
                      <p className="text-[11px] text-[#5C4F47] tabular-nums flex items-center gap-1.5">
                        <span>
                          Rating {vendor.rating.toFixed(1)} ·{' '}
                          {vendor.experienceYears} yrs
                        </span>
                        {vendor.mediaGallery &&
                          vendor.mediaGallery.some((m) => m.type === 'video') && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#9E1B24]/10 text-[#9E1B24] text-[10px] font-medium">
                              <Film className="w-2.5 h-2.5" />
                              <span>Video</span>
                            </span>
                          )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <p className="text-[#1E1614] font-medium">{vendor.category}</p>
                  <p className="text-[11px] text-[#5C4F47] truncate max-w-[220px]">
                    {vendor.subCategories.join(' · ')}
                  </p>
                </td>
                <td className="py-3 px-4 text-[#5C4F47]">{vendor.location}</td>
                <td className="py-3 px-4 text-[#9E1B24] font-medium tabular-nums">
                  ₹{vendor.startingPrice.toLocaleString('en-IN')}
                  <span className="block text-[10px] text-[#5C4F47] font-normal">
                    {vendor.priceUnit}
                  </span>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleVendorFeatured(vendor.id);
                        onNotify(
                          vendor.featured
                            ? `Removed "${vendor.name}" from Featured Vendors strip.`
                            : `Marked "${vendor.name}" as Featured on Home.`
                        );
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 border cursor-pointer ${
                        vendor.featured
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614] font-medium'
                          : 'border-[#C59B27]/30 text-[#5C4F47] hover:text-[#1E1614]'
                      }`}
                    >
                      <Star
                        className={`w-3 h-3 ${
                          vendor.featured ? 'text-[#C59B27] fill-[#C59B27]' : ''
                        }`}
                      />
                      <span>{vendor.featured ? 'Featured' : 'Standard'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditDrawer(vendor)}
                      aria-label={`Edit ${vendor.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingUnpublish(vendor)}
                      aria-label={
                        vendor.isPublished === false
                          ? `Republish ${vendor.name}`
                          : `Unpublish ${vendor.name}`
                      }
                      title={
                        vendor.isPublished === false
                          ? 'Republish to Public Directory'
                          : 'Hide / Unpublish (Delist)'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 border cursor-pointer ${
                        vendor.isPublished === false
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614]'
                          : 'border-[#C59B27]/40 bg-[#FFFDF9] text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                      }`}
                    >
                      {vendor.isPublished === false ? (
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
                        onClick={() => setPendingDelete(vendor)}
                        aria-label={`Delete ${vendor.name}`}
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
          totalItems={filteredVendors.length}
          itemsPerPage={ADMIN_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          itemLabel="Vendors"
          compact
        />
      </div>
      )}

      {/* Create / Edit Vendor Slide-Over Drawer */}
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
                    Vendors CMS Editor
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    {editingVendorId ? 'Edit Vendor Listing' : 'Add New Vendor'}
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
                  label="Vendor Portfolio Cover Photo"
                  value={form.imageUrl}
                  onChange={(url) =>
                    setForm((prev) => ({ ...prev, imageUrl: url }))
                  }
                  fallbackImage="/images/scenography-chandeliers.jpg"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Artisan / Studio Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="e.g., Atelier Gulab & Gold"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Vendor Category ({vendorCategories.length} Disciplines) *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        handleCategoryChange(e.target.value as VendorCategory)
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    >
                      {vendorCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      {form.category &&
                      form.category !== '__other__' &&
                      !vendorCategories.includes(form.category) ? (
                        <option value={form.category}>{form.category}</option>
                      ) : null}
                      <option value="__other__">Other (Specify)</option>
                    </select>
                    {form.category === '__other__' ? (
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Specify custom vendor category..."
                        className="mt-2 w-full h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Base Location (Pan-India) *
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
                      Starting Rate (₹ INR) *
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={500}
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
                      Pricing Unit
                    </label>
                    <input
                      type="text"
                      value={form.priceUnit}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          priceUnit: e.target.value,
                        }))
                      }
                      placeholder="e.g., per celebration / per guest"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Experience (Years)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={form.experienceYears}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          experienceYears: Number(e.target.value),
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
                </div>

                {/* Dynamic Sub-Categories Multi-Select */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#1E1614]">
                    Sub-Categories for {form.category}
                  </p>
                  <div
                    data-lenis-prevent
                    className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto overscroll-contain p-3 bg-[#FBF7F0] border border-[#C59B27]/30"
                  >
                    {[
                      ...currentCategorySubs,
                      ...form.subCategories.filter(
                        (s) => !currentCategorySubs.includes(s)
                      ),
                    ].map((sub) => {
                      const active = form.subCategories.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubCategory(sub)}
                          className={`px-2.5 py-1 text-[11px] border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            active
                              ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                              : 'border-[#C59B27]/35 bg-[#FFFDF9] text-[#1E1614]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowCustomSub((v) => !v)}
                      className="px-2.5 py-1 text-[11px] border border-dashed border-[#C59B27] bg-[#FFFDF9] text-[#7A1620] hover:bg-[#F3EBE0] transition-colors cursor-pointer"
                    >
                      + Other (Specify)
                    </button>
                  </div>
                  {showCustomSub ? (
                    <div className="flex gap-2 pt-1 max-w-sm">
                      <input
                        type="text"
                        value={customSubInput}
                        onChange={(e) => setCustomSubInput(e.target.value)}
                        placeholder="Specify custom sub-category..."
                        className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = customSubInput.trim();
                          if (!clean) return;
                          if (!form.subCategories.includes(clean)) {
                            setForm((prev) => ({
                              ...prev,
                              subCategories: [...prev.subCategories, clean],
                            }));
                          }
                          setCustomSubInput('');
                          setShowCustomSub(false);
                        }}
                        className="px-3 h-9 bg-[#9E1B24] text-[#FFFDF9] text-xs font-medium hover:bg-[#82151D] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : null}
                </div>

                <div>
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
                    <span>Feature in Home Featured Vendors Strip</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Core Specialties (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.specialtiesText}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          specialtiesText: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Portfolio Highlights (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.highlightsText}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          highlightsText: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Editorial Bio &amp; Description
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
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                {/* Mixed Photo + Video Portfolio Gallery Manager */}
                <MediaGalleryManager
                  label="Vendor Portfolio Photo & Showreel Gallery"
                  items={form.mediaGallery}
                  onChange={(next) =>
                    setForm((prev) => ({ ...prev, mediaGallery: next }))
                  }
                  coverUrl={form.imageUrl}
                  onSetCover={(url) =>
                    setForm((prev) => ({ ...prev, imageUrl: url }))
                  }
                  fallbackPoster={
                    form.imageUrl || '/images/scenography-chandeliers.jpg'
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
                    {editingVendorId
                      ? 'Save Vendor Changes'
                      : 'Publish Vendor Live'}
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
            ? 'This vendor will immediately reappear on the public artisan directory.'
            : 'This vendor will be hidden from the public website immediately while preserving the record in Admin.'
        }
        confirmLabel={
          pendingUnpublish?.isPublished === false
            ? 'Republish Vendor'
            : 'Unpublish Vendor'
        }
        onCancel={() => setPendingUnpublish(null)}
        onConfirm={() => {
          if (pendingUnpublish) {
            const wasDelisted = pendingUnpublish.isPublished === false;
            toggleVendorPublished(pendingUnpublish.id);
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
        description="This vendor will be permanently removed from the 14-category artisan directory."
        confirmLabel="Delete Vendor"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteVendor(pendingDelete.id);
            onNotify(`Deleted vendor "${pendingDelete.name}".`);
            setPendingDelete(null);
          }
        }}
      />

      <CategoryManagerModal
        isOpen={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        type="vendor"
      />
    </div>
  );
}
