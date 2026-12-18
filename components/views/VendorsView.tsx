'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLuxuryScrollAnimations } from '@/lib/gsap-animations';
import {
  ArrowUpRight,
  Check,
  Flower2,
  Heart,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CELEBRATION_THEMES,
  DirectorySortOption,
  LOCATIONS,
  VENDOR_CATEGORIES,
  VENDOR_SUBCATEGORIES,
  Vendor,
  VendorCategory,
} from '@/lib/twd-types';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import {
  DIRECTORY_SORT_OPTIONS,
  VENDOR_BUDGET_OPTIONS,
  getBudgetLabel,
  getSortLabel,
  matchesBudgetRange,
  matchesVendorTheme,
  sortDirectoryItems,
} from '@/lib/directory-filters';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MediaDetailStage } from '@/components/ui/MediaDetailStage';
import { CardSkeletonGrid } from '@/components/ui/CardSkeleton';
import { SkeletonBar } from '@/components/ui/LuxurySkeletons';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { Pagination } from '@/components/ui/Pagination';

const ITEMS_PER_PAGE = 9;

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function VendorsView() {
  const {
    data,
    cloudStatus,
    vendorCategories,
    filters,
    setFilters,
    resetFilters,
    startInquiry,
    addLead,
    showToast,
    toggleVendorShortlist,
    focusedEntity,
    clearFocusedEntity,
  } = useTWDData();
  const isFetchingDirectory = cloudStatus.connectionState === 'syncing';
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const viewRef = useRef<HTMLDivElement>(null);
  const gridSectionRef = useRef<HTMLElement>(null);
  useLuxuryScrollAnimations(viewRef, [isFetchingDirectory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  const activeVendor = useMemo(() => {
    if (selectedVendor) return selectedVendor;
    if (focusedEntity?.type === 'vendor') {
      return data.vendors.find((v) => v.id === focusedEntity.id) ?? null;
    }
    return null;
  }, [selectedVendor, focusedEntity, data.vendors]);

  // Inline Modal Enquire Now Form state
  const [enqName, setEnqName] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqDate, setEnqDate] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitted, setEnqSubmitted] = useState(false);

  const openVendorModal = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setEnqSubmitted(false);
    setEnqMessage('');
  };

  const closeVendorModal = () => {
    setSelectedVendor(null);
    if (focusedEntity?.type === 'vendor') {
      clearFocusedEntity();
    }
  };

  const handleInlineVendorEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendor || !enqName.trim() || !enqPhone.trim()) return;

    addLead({
      coupleName: enqName.trim(),
      phone: enqPhone.trim(),
      email: enqEmail.trim() || 'concierge-request@theweddingdreams.in',
      eventDate: enqDate || 'Flexible Dates',
      location: activeVendor.location,
      guestCount: '300–700',
      theme: 'Royal Heritage',
      budgetRange: `${formatINR(activeVendor.startingPrice)} (${activeVendor.priceUnit})`,
      estimatedValueLakhs: Math.max(
        1,
        Number((activeVendor.startingPrice / 100000).toFixed(1))
      ),
      source: 'Vendor',
      interestedIn: `${activeVendor.category}: ${activeVendor.name}`,
      message:
        enqMessage.trim() ||
        `Direct booking & availability enquiry for ${activeVendor.name} (${activeVendor.category} — ${activeVendor.subCategories.join(', ')}).`,
    });

    setEnqSubmitted(true);
    showToast(
      `Direct artisan enquiry for ${activeVendor.name} has been logged to our CRM.`
    );
    setEnqName('');
    setEnqPhone('');
    setEnqEmail('');
    setEnqDate('');
    setEnqMessage('');
  };

  const availableSubCategories = useMemo<readonly string[]>(() => {
    if (
      !filters.vendorCategory ||
      !(filters.vendorCategory in VENDOR_SUBCATEGORIES)
    ) {
      return [];
    }
    return (
      (VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[
        filters.vendorCategory
      ] ?? []
    );
  }, [filters.vendorCategory]);

  const filteredVendors = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    const matched = data.vendors.filter((vendor) => {
      if (vendor.isPublished === false) return false;
      if (filters.location && vendor.location !== filters.location) return false;
      if (filters.vendorCategory && vendor.category !== filters.vendorCategory)
        return false;
      if (
        filters.vendorSubCategory &&
        !vendor.subCategories.includes(filters.vendorSubCategory)
      )
        return false;
      if (
        !matchesBudgetRange(vendor.startingPrice / 100000, filters.budgetRange)
      )
        return false;
      if (!matchesVendorTheme(vendor, filters.theme)) return false;
      if (filters.featuredOnly && !vendor.featured) return false;
      if (
        filters.shortlistedOnly &&
        !data.shortlistedVendorIds.includes(vendor.id)
      )
        return false;
      if (q) {
        const haystack =
          `${vendor.name} ${vendor.category} ${vendor.subCategories.join(' ')} ${vendor.location} ${vendor.description} ${vendor.specialties.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return sortDirectoryItems(matched, filters.sortBy);
  }, [data.vendors, data.shortlistedVendorIds, filters]);

  const paginatedVendors = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredVendors.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredVendors, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    gridSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.vendorCategory) {
      chips.push({
        key: 'vendorCategory',
        label: `Category: ${filters.vendorCategory}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            vendorCategory: '',
            vendorSubCategory: '',
          })),
      });
    }
    if (filters.vendorSubCategory) {
      chips.push({
        key: 'vendorSubCategory',
        label: `Specialty: ${filters.vendorSubCategory}`,
        onRemove: () =>
          setFilters((prev) => ({ ...prev, vendorSubCategory: '' })),
      });
    }
    if (filters.location) {
      chips.push({
        key: 'location',
        label: `Location: ${filters.location}`,
        onRemove: () => setFilters((prev) => ({ ...prev, location: '' })),
      });
    }
    if (filters.budgetRange) {
      chips.push({
        key: 'budgetRange',
        label: `Budget: ${getBudgetLabel(VENDOR_BUDGET_OPTIONS, filters.budgetRange)}`,
        onRemove: () => setFilters((prev) => ({ ...prev, budgetRange: '' })),
      });
    }
    if (filters.theme) {
      chips.push({
        key: 'theme',
        label: `Theme: ${filters.theme}`,
        onRemove: () => setFilters((prev) => ({ ...prev, theme: '' })),
      });
    }
    if (filters.searchQuery.trim()) {
      chips.push({
        key: 'searchQuery',
        label: `Search: “${filters.searchQuery.trim()}”`,
        onRemove: () => setFilters((prev) => ({ ...prev, searchQuery: '' })),
      });
    }
    if (filters.featuredOnly) {
      chips.push({
        key: 'featuredOnly',
        label: 'Signature Featured',
        onRemove: () =>
          setFilters((prev) => ({ ...prev, featuredOnly: false })),
      });
    }
    if (filters.shortlistedOnly) {
      chips.push({
        key: 'shortlistedOnly',
        label: 'Shortlisted Only',
        onRemove: () =>
          setFilters((prev) => ({ ...prev, shortlistedOnly: false })),
      });
    }
    if (filters.sortBy !== 'relevance') {
      chips.push({
        key: 'sortBy',
        label: getSortLabel(filters.sortBy),
        onRemove: () =>
          setFilters((prev) => ({ ...prev, sortBy: 'relevance' })),
      });
    }
    return chips;
  }, [filters, setFilters]);

  const hasActiveFilters = activeFilterChips.length > 0;

  return (
    <div ref={viewRef} className="min-h-screen bg-[#FBF7F0] text-[#1E1614]">
      {/* Sunlit Champagne Silk Editorial Masthead */}
      <section className="bg-[#F3EBE0] text-[#1E1614] pt-32 pb-14 border-b border-[#C59B27]/30">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div
            data-gsap="reveal"
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
          >
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
                <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" />
                <span>
                  14-Category Empaneled Guild · {data.vendors.length} Master
                  Artisans &amp; Specialists
                </span>
              </div>
              <h1 className="font-serif text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.06] font-normal text-[#1E1614]">
                Curated Wedding{' '}
                <span className="italic text-[#9E1B24]">
                  Vendors &amp; Artisans
                </span>
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm text-[#5C4F47] leading-relaxed">
                Explore every discipline of a complete Indian wedding—from
                architectural decorators, royal caterers, and live Sufi bands to
                pandits, baraat ensembles, hospitality concierges, and technical
                production.
              </p>
            </div>
          </div>

          {/* Interactive 14-Category Tabs */}
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  vendorCategory: '',
                  vendorSubCategory: '',
                }))
              }
              className={`px-3.5 py-2 text-xs tracking-wide border transition-colors cursor-pointer whitespace-nowrap tabular-nums rounded-xl ${
                !filters.vendorCategory
                  ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                  : 'border-[#C59B27]/35 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24]'
              }`}
            >
              All {vendorCategories.length} Categories ({data.vendors.length})
            </button>
            {vendorCategories.map((category) => {
              const isActive = filters.vendorCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      vendorCategory: isActive ? '' : category,
                      vendorSubCategory: '',
                    }))
                  }
                  className={`px-3.5 py-2 text-xs tracking-wide border transition-colors cursor-pointer whitespace-nowrap rounded-xl ${
                    isActive
                      ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                      : 'border-[#C59B27]/35 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Search + Sub-Category + Location + Budget + Theme + Sort Toolbar */}
          <div className="mt-5 bg-[#FFFDF9] border border-[#C59B27]/35 p-4 sm:p-5 space-y-4 rounded-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
              {/* Search */}
              <div
                className={
                  availableSubCategories.length > 0
                    ? 'lg:col-span-4 relative'
                    : 'lg:col-span-8 relative'
                }
              >
                <Search className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={filters.searchQuery}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      searchQuery: e.target.value,
                    }))
                  }
                  placeholder="Search decorator, drone cinema, pandit, dhol, bar setup..."
                  className="w-full h-11 pl-10 pr-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>

              {/* Dynamic Sub-Category Dropdown (shown when a category is selected) */}
              {availableSubCategories.length > 0 && (
                <div className="lg:col-span-4 relative">
                  <CustomSelect
                    aria-label="Filter by Vendor Sub-Category"
                    value={filters.vendorSubCategory}
                    onValueChange={(value) =>
                      setFilters((prev) => ({
                        ...prev,
                        vendorSubCategory: value,
                      }))
                    }
                    className="h-11 border-[#C59B27]/30"
                  >
                    <option value="">All {filters.vendorCategory} Types</option>
                    {availableSubCategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </CustomSelect>
                </div>
              )}

              {/* Location */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Filter vendors by city"
                  value={filters.location}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      location: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  <option value="">All 22 Locations</option>
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-12 gap-3.5">
              {/* Budget / Price Range (in ₹ Lakhs) */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Filter vendors by budget in Lakhs"
                  value={filters.budgetRange}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      budgetRange: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  {VENDOR_BUDGET_OPTIONS.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>

              {/* Wedding Theme */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Filter vendors by wedding theme"
                  value={filters.theme}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      theme: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  <option value="">All Wedding Themes</option>
                  {CELEBRATION_THEMES.map((theme) => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </CustomSelect>
              </div>

              {/* Sort By */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Sort Vendors"
                  value={filters.sortBy}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      sortBy: value as DirectorySortOption,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  {DIRECTORY_SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            {/* Sub-row toggles & active count */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#C59B27]/25 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                {isFetchingDirectory ? (
                  <span className="inline-flex items-center gap-2 text-[#5C4F47] pr-1">
                    <SkeletonBar className="h-3.5 w-40 inline-block" />
                  </span>
                ) : (
                  <span className="text-[#5C4F47] tabular-nums pr-1">
                    Showing{' '}
                    <strong className="text-[#9E1B24] font-semibold">
                      {filteredVendors.length}
                    </strong>{' '}
                    of {data.vendors.length} Vendors
                  </span>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      featuredOnly: !prev.featuredOnly,
                    }))
                  }
                  className={`px-3 py-1.5 border transition-colors cursor-pointer whitespace-nowrap rounded-xl ${
                    filters.featuredOnly
                      ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                      : 'border-[#C59B27]/35 text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#1E1614]'
                  }`}
                >
                  Signature Featured Only
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      shortlistedOnly: !prev.shortlistedOnly,
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border transition-colors cursor-pointer whitespace-nowrap tabular-nums rounded-xl ${
                    filters.shortlistedOnly
                      ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                      : 'border-[#C59B27]/35 text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#1E1614]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      filters.shortlistedOnly
                        ? 'fill-current'
                        : 'text-[#9E1B24]'
                    }`}
                  />
                  <span>Shortlisted ({data.shortlistedVendorIds.length})</span>
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-[#9E1B24] hover:text-[#1E1614] font-medium transition-colors cursor-pointer rounded-xl"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            {/* Active Filter Chips Bar */}
            {activeFilterChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#C59B27]/20">
                <span className="text-[11px] tracking-[0.08em] uppercase text-[#5C4F47] mr-1">
                  Active Filters:
                </span>
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3 h-3 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Vendors Grid */}
      <section
        ref={gridSectionRef}
        className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20 scroll-mt-24"
      >
        {isFetchingDirectory ? (
          <CardSkeletonGrid count={6} variant="vendor" />
        ) : filteredVendors.length === 0 ? (
          <div className="border border-[#C59B27]/35 bg-[#FFFDF9] p-12 text-center max-w-xl mx-auto space-y-4 rounded-2xl">
            <h2 className="font-serif text-3xl text-[#1E1614]">
              No artisans listed in this exact filter combination
            </h2>
            <p className="text-sm text-[#5C4F47] leading-relaxed">
              Nearly all of our empaneled studios travel across Delhi NCR,
              Rajasthan, and Uttarakhand. Clear your filters to explore our full
              14-category guild.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer rounded-xl"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <>
            <div
              data-gsap-stagger
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8"
            >
              {paginatedVendors.map((vendor) => {
              const isShortlisted = data.shortlistedVendorIds.includes(
                vendor.id
              );
              return (
                <article
                  key={vendor.id}
                  data-gsap-item
                  className="group bg-[#FFFDF9] border border-[#C59B27]/30 hover:border-[#9E1B24]/60 transition-colors duration-400 flex flex-col justify-between rounded-2xl"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EBE0]">
                      <SmartMediaSlider
                        coverImage={vendor.imageUrl}
                        mediaGallery={vendor.mediaGallery}
                        title={vendor.name}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        onSurfaceClick={() => openVendorModal(vendor)}
                      />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVendorShortlist(vendor.id);
                        }}
                        aria-label={
                          isShortlisted
                            ? `Remove ${vendor.name} from shortlist`
                            : `Save ${vendor.name} to shortlist`
                        }
                        aria-pressed={isShortlisted}
                        className={`absolute top-3.5 right-3.5 z-20 w-9 h-9 flex items-center justify-center border transition-colors cursor-pointer rounded-xl ${
                          isShortlisted
                            ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9]/90 border-[#C59B27]/45 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`}
                          strokeWidth={1.7}
                        />
                      </button>

                      <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 flex items-center justify-between text-xs text-[#FFFDF9]">
                        <span className="text-[#F3DF99] truncate pr-2">
                          {vendor.category}
                        </span>
                        <span className="tabular-nums text-[#FFFDF9]/90 shrink-0">
                          {vendor.experienceYears} yrs exp
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openVendorModal(vendor)}
                      className="text-left block w-full p-6 space-y-2.5 cursor-pointer focus-visible:outline-none rounded-xl"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5C4F47]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                          <span className="truncate">{vendor.location}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-[#1E1614] font-medium shrink-0">
                          <Star className="w-3.5 h-3.5 text-[#C59B27] fill-[#C59B27]" />
                          {vendor.rating.toFixed(1)}
                        </span>
                      </div>

                      <h2 className="font-serif text-2xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-snug">
                        {vendor.name}
                      </h2>

                      <p className="text-xs text-[#9E1B24]/90 truncate">
                        {vendor.subCategories.join(' · ')}
                      </p>

                      <p className="text-sm text-[#5C4F47] leading-relaxed line-clamp-2">
                        {vendor.description}
                      </p>
                    </button>
                  </div>

                  <div className="px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-serif text-xl text-[#1E1614] tabular-nums">
                        {formatINR(vendor.startingPrice)}
                      </p>
                      <p className="text-[11px] text-[#5C4F47]">
                        {vendor.priceUnit}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openVendorModal(vendor)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
                    >
                      <span>Portfolio &amp; Enquire</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
            </div>

            <Pagination
              currentPage={currentPage}
              totalItems={filteredVendors.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
              itemLabel="Vendors"
            />
          </>
        )}
      </section>

      {/* Vendor Portfolio Detail Modal + Inline CRM Enquire Now Form */}
      <AnimatePresence>
        {activeVendor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeVendorModal}
            data-lenis-prevent
            className="fixed inset-0 z-50 bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative w-full max-w-5xl bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/50 overflow-hidden my-auto max-h-[92vh] overflow-y-auto overscroll-contain rounded-2xl"
            >
              <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleVendorShortlist(activeVendor.id)}
                  aria-label="Shortlist vendor"
                  className={`w-10 h-10 flex items-center justify-center border transition-colors cursor-pointer rounded-xl ${
                    data.shortlistedVendorIds.includes(activeVendor.id)
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FFFDF9]/90 border-[#C59B27]/45 text-[#1E1614] hover:text-[#9E1B24]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      data.shortlistedVendorIds.includes(activeVendor.id)
                        ? 'fill-current'
                        : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={closeVendorModal}
                  aria-label="Close vendor portfolio"
                  className="w-10 h-10 flex items-center justify-center bg-[#FFFDF9]/90 border border-[#C59B27]/45 text-[#1E1614] hover:text-[#9E1B24] cursor-pointer rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 relative">
                  <MediaDetailStage
                    key={activeVendor.id}
                    coverImage={activeVendor.imageUrl}
                    title={activeVendor.name}
                    mediaGallery={activeVendor.mediaGallery}
                    aspectClass="aspect-[4/3] md:h-full md:min-h-[540px]"
                  />
                </div>
                <div className="md:col-span-7 p-6 sm:p-9 pb-24 md:pb-9 space-y-5">
                  <div className="space-y-2 pr-20">
                    <p className="text-xs text-[#9E1B24] font-medium tracking-[0.1em]">
                      {activeVendor.category} · {activeVendor.location}
                    </p>
                    <h2 className="font-serif text-3xl text-[#1E1614] leading-tight">
                      {activeVendor.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C4F47] tabular-nums pt-1">
                      <span>
                        {formatINR(activeVendor.startingPrice)}{' '}
                        {activeVendor.priceUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {activeVendor.experienceYears} Years Experience
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Rating {activeVendor.rating.toFixed(1)} / 5.0</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#5C4F47] leading-relaxed">
                    {activeVendor.description}
                  </p>

                  <div className="pt-3 border-t border-[#C59B27]/30 space-y-2">
                    <p className="text-xs font-medium tracking-[0.08em] text-[#9E1B24]">
                      Empaneled Sub-Categories &amp; Specialties
                    </p>
                    <p className="text-xs text-[#1E1614]/85 leading-relaxed">
                      {activeVendor.subCategories.join('  ·  ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#C59B27]/30 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2 flex-1 min-w-[220px]">
                      <p className="text-xs font-medium tracking-[0.08em] text-[#9E1B24]">
                        Portfolio Credentials
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#1E1614]/85">
                        {activeVendor.portfolioHighlights.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Inline Enquire Now CRM Form */}
                  <div className="pt-4 border-t border-[#C59B27]/35 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-xl text-[#1E1614]">
                        Enquire Now · Check Availability
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const v = activeVendor;
                          closeVendorModal();
                          startInquiry({
                            interestedIn: `${v.category}: ${v.name}`,
                            location: v.location,
                          });
                        }}
                        className="text-[11px] text-[#9E1B24] hover:text-[#1E1614] underline underline-offset-4 cursor-pointer rounded-xl"
                      >
                        Full Consultation Form
                      </button>
                    </div>

                    {enqSubmitted ? (
                      <div className="bg-[#FFFDF9] border border-[#C59B27]/50 p-4 text-xs space-y-1.5 rounded-2xl">
                        <p className="text-[#9E1B24] font-medium flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          <span>
                            Enquiry logged for {activeVendor.name}
                          </span>
                        </p>
                        <p className="text-[#5C4F47]">
                          Saved directly to our CRM desk. Our vendor curator
                          will respond with availability and custom package
                          rates.
                        </p>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleInlineVendorEnquiry}
                        className="space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={enqName}
                            onChange={(e) => setEnqName(e.target.value)}
                            placeholder="Couple / Family Name *"
                            className="h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                          <input
                            type="tel"
                            required
                            value={enqPhone}
                            onChange={(e) => setEnqPhone(e.target.value)}
                            placeholder="Phone / WhatsApp *"
                            className="h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                          <input
                            type="email"
                            value={enqEmail}
                            onChange={(e) => setEnqEmail(e.target.value)}
                            placeholder="Email Address"
                            className="h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                          <input
                            type="date"
                            value={enqDate}
                            onChange={(e) => setEnqDate(e.target.value)}
                            aria-label="Preferred Celebration Date"
                            className="h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                        </div>
                        <input
                          type="text"
                          value={enqMessage}
                          onChange={(e) => setEnqMessage(e.target.value)}
                          placeholder="Events needed (Haldi, Sangeet, Wedding) or venue city..."
                          className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                          <a
                            href={buildWhatsAppUrl(
                              data.brand.whatsappNumber?.trim() ||
                                DEFAULT_CONCIERGE_WHATSAPP,
                              buildPublicEnquiryMessage({
                                itemName: activeVendor.name,
                                itemDetail:
                                  activeVendor.category || activeVendor.location,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#1FBE5B] text-white text-xs font-medium rounded-xl transition-colors"
                          >
                            <WhatsAppIcon className="w-4 h-4" />
                            <span>WhatsApp Inquiry</span>
                          </a>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={closeVendorModal}
                              className="px-4 py-2.5 border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] cursor-pointer rounded-xl"
                            >
                              Close
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide cursor-pointer rounded-xl"
                            >
                              <span>Enquire Now</span>
                              <Send className="w-3.5 h-3.5 text-[#F3DF99]" />
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Mobile Sticky Bottom Action Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-[#FBF7F0]/95 backdrop-blur-md border-t border-[#C59B27]/30 px-4 py-3 grid grid-cols-3 gap-2"
            >
              <a
                href="tel:+919871211995"
                className="h-10 rounded-xl border border-[#C59B27]/55 bg-[#FFFDF9] text-[#1E1614] text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#7A1620]" />
                <span>Call</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  data.brand.whatsappNumber?.trim() ||
                    DEFAULT_CONCIERGE_WHATSAPP,
                  buildPublicEnquiryMessage({
                    itemName: activeVendor.name,
                    itemDetail:
                      activeVendor.location || activeVendor.category,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-xl bg-[#7A1620] text-[#FBF7F0] text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#F3DF99]" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => toggleVendorShortlist(activeVendor.id)}
                className={`h-10 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  data.shortlistedVendorIds.includes(activeVendor.id)
                    ? 'bg-[#7A1620]/10 border-[#7A1620] text-[#7A1620]'
                    : 'bg-[#FFFDF9] border-[#C59B27]/55 text-[#1E1614]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    data.shortlistedVendorIds.includes(activeVendor.id)
                      ? 'fill-[#7A1620] text-[#7A1620]'
                      : 'text-[#C59B27]'
                  }`}
                />
                <span>
                  {data.shortlistedVendorIds.includes(activeVendor.id)
                    ? 'Saved'
                    : 'Shortlist'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
