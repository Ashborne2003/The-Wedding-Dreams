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
  RotateCcw,
  Search,
  Send,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CELEBRATION_THEMES,
  CelebrationTheme,
  DirectorySortOption,
  GUEST_COUNT_OPTIONS,
  LOCATIONS,
  VENUE_CATEGORIES,
  Venue,
} from '@/lib/twd-types';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import {
  DIRECTORY_SORT_OPTIONS,
  VENUE_BUDGET_OPTIONS,
  getBudgetLabel,
  getSortLabel,
  matchesBudgetRange,
  sortDirectoryItems,
} from '@/lib/directory-filters';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MediaDetailStage } from '@/components/ui/MediaDetailStage';
import {
  DirectoryCardSkeletonGrid,
  SkeletonBar,
} from '@/components/ui/LuxurySkeletons';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { Pagination } from '@/components/ui/Pagination';

const ITEMS_PER_PAGE = 9;

function matchesGuestFilter(venue: Venue, guestCount: string): boolean {
  if (!guestCount) return true;
  if (guestCount === 'Under 100') return venue.minGuests <= 100;
  if (guestCount === '100–300')
    return venue.maxGuests >= 100 && venue.minGuests <= 300;
  if (guestCount === '300–700')
    return venue.maxGuests >= 300 && venue.minGuests <= 700;
  if (guestCount === '700+') return venue.maxGuests >= 700;
  return true;
}

export function VenuesView() {
  const {
    data,
    cloudStatus,
    venueCategories,
    filters,
    setFilters,
    resetFilters,
    startInquiry,
    addLead,
    showToast,
    toggleVenueShortlist,
    focusedEntity,
    clearFocusedEntity,
  } = useTWDData();
  const isFetchingDirectory = cloudStatus.connectionState === 'syncing';
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const viewRef = useRef<HTMLDivElement>(null);
  const gridSectionRef = useRef<HTMLElement>(null);
  useLuxuryScrollAnimations(viewRef, [isFetchingDirectory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const locParam = new URLSearchParams(window.location.search).get(
      'location'
    );
    if (locParam && filters.location !== locParam) {
      setFilters((prev) => ({ ...prev, location: locParam }));
    }
  }, [filters.location, setFilters]);

  const activeVenue = useMemo(() => {
    if (selectedVenue) return selectedVenue;
    if (focusedEntity?.type === 'venue') {
      return data.venues.find((v) => v.id === focusedEntity.id) ?? null;
    }
    return null;
  }, [selectedVenue, focusedEntity, data.venues]);

  // Inline Modal Enquire Now Form state
  const [enqName, setEnqName] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqDate, setEnqDate] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitted, setEnqSubmitted] = useState(false);

  const openVenueModal = (venue: Venue) => {
    setSelectedVenue(venue);
    setEnqSubmitted(false);
    setEnqMessage('');
  };

  const closeVenueModal = () => {
    setSelectedVenue(null);
    if (focusedEntity?.type === 'venue') {
      clearFocusedEntity();
    }
  };

  const handleInlineVenueEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVenue || !enqName.trim() || !enqPhone.trim()) return;

    addLead({
      coupleName: enqName.trim(),
      phone: enqPhone.trim(),
      email: enqEmail.trim() || 'concierge-request@theweddingdreams.in',
      eventDate: enqDate || 'Flexible Dates',
      location: activeVenue.location,
      guestCount: activeVenue.guestCapacity,
      theme: activeVenue.themes[0] || 'Royal Heritage',
      budgetRange: `Starting ₹${activeVenue.startingPrice}L`,
      estimatedValueLakhs: activeVenue.startingPrice,
      source: 'Venue',
      interestedIn: `Venue: ${activeVenue.name}`,
      message:
        enqMessage.trim() ||
        `Direct availability & buyout proposal request for ${activeVenue.name} (${activeVenue.location}).`,
    });

    setEnqSubmitted(true);
    showToast(
      `Direct venue enquiry for ${activeVenue.name} has been logged to our CRM.`
    );
    setEnqName('');
    setEnqPhone('');
    setEnqEmail('');
    setEnqDate('');
    setEnqMessage('');
  };

  const filteredVenues = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    const matched = data.venues.filter((venue) => {
      if (venue.isPublished === false) return false;
      if (filters.location && venue.location !== filters.location) return false;
      if (filters.venueCategory && venue.category !== filters.venueCategory)
        return false;
      if (!matchesGuestFilter(venue, filters.guestCount)) return false;
      if (
        filters.theme &&
        !venue.themes.includes(filters.theme as CelebrationTheme)
      )
        return false;
      if (!matchesBudgetRange(venue.startingPrice, filters.budgetRange))
        return false;
      if (filters.featuredOnly && !venue.featured) return false;
      if (
        filters.shortlistedOnly &&
        !data.shortlistedVenueIds.includes(venue.id)
      )
        return false;
      if (q) {
        const haystack =
          `${venue.name} ${venue.location} ${venue.category} ${venue.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return sortDirectoryItems(matched, filters.sortBy);
  }, [data.venues, data.shortlistedVenueIds, filters]);

  const paginatedVenues = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredVenues.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredVenues, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    gridSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.location) {
      chips.push({
        key: 'location',
        label: `Location: ${filters.location}`,
        onRemove: () => setFilters((prev) => ({ ...prev, location: '' })),
      });
    }
    if (filters.venueCategory) {
      chips.push({
        key: 'venueCategory',
        label: `Category: ${filters.venueCategory}`,
        onRemove: () => setFilters((prev) => ({ ...prev, venueCategory: '' })),
      });
    }
    if (filters.budgetRange) {
      chips.push({
        key: 'budgetRange',
        label: `Budget: ${getBudgetLabel(VENUE_BUDGET_OPTIONS, filters.budgetRange)}`,
        onRemove: () => setFilters((prev) => ({ ...prev, budgetRange: '' })),
      });
    }
    if (filters.guestCount) {
      chips.push({
        key: 'guestCount',
        label: `Guests: ${filters.guestCount}`,
        onRemove: () => setFilters((prev) => ({ ...prev, guestCount: '' })),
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
                  Curated Heritage Portfolio · {data.venues.length} Properties ·
                  22 Destinations
                </span>
              </div>
              <h1 className="font-serif text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.06] font-normal text-[#1E1614]">
                Luxury Wedding{' '}
                <span className="italic text-[#9E1B24]">
                  Venues &amp; Palaces
                </span>
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm text-[#5C4F47] leading-relaxed">
                From Chattarpur sandstone farmhouses and Aerocity five-star
                ballrooms to Udaipur lakeside palaces and Himalayan private
                villas.
              </p>
            </div>
          </div>

          {/* Crisp Warm Ivory Interactive Filter Toolbar */}
          <div className="mt-10 bg-[#FFFDF9] border border-[#C59B27]/35 p-4 sm:p-5 space-y-4 rounded-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
              {/* Search */}
              <div className="lg:col-span-4 relative">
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
                  placeholder="Search palace, lawn, city..."
                  className="w-full h-11 pl-10 pr-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>

              {/* Location */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Filter by City and Region"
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

              {/* Category */}
              <div className="lg:col-span-4 relative">
                <CustomSelect
                  aria-label="Filter by Venue Category"
                  value={filters.venueCategory}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      venueCategory: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  <option value="">All {venueCategories.length} Categories</option>
                  {venueCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
              {/* Budget / Price Range (in ₹ Lakhs) */}
              <div className="lg:col-span-3 relative">
                <CustomSelect
                  aria-label="Filter by Budget in Lakhs"
                  value={filters.budgetRange}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      budgetRange: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  {VENUE_BUDGET_OPTIONS.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>

              {/* Wedding Theme */}
              <div className="lg:col-span-3 relative">
                <CustomSelect
                  aria-label="Filter by Wedding Theme"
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

              {/* Guest Count */}
              <div className="lg:col-span-3 relative">
                <CustomSelect
                  aria-label="Filter by Guest Count"
                  value={filters.guestCount}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      guestCount: value,
                    }))
                  }
                  className="h-11 border-[#C59B27]/30"
                >
                  <option value="">Any Guest Count</option>
                  {GUEST_COUNT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt} Guests
                    </option>
                  ))}
                </CustomSelect>
              </div>

              {/* Sort By */}
              <div className="lg:col-span-3 relative">
                <CustomSelect
                  aria-label="Sort Venues"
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

            {/* Filter Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#C59B27]/25 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                {isFetchingDirectory ? (
                  <span className="inline-flex items-center gap-2 text-[#5C4F47] pr-1">
                    <SkeletonBar className="h-3.5 w-36 inline-block" />
                  </span>
                ) : (
                  <span className="text-[#5C4F47] tabular-nums pr-1">
                    Showing{' '}
                    <strong className="text-[#9E1B24] font-semibold">
                      {filteredVenues.length}
                    </strong>{' '}
                    of {data.venues.length} Venues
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
                      filters.shortlistedOnly ? 'fill-current' : 'text-[#9E1B24]'
                    }`}
                  />
                  <span>Shortlisted ({data.shortlistedVenueIds.length})</span>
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

      {/* Venues Directory Grid */}
      <section
        ref={gridSectionRef}
        className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20 scroll-mt-24"
      >
        {isFetchingDirectory ? (
          <DirectoryCardSkeletonGrid count={6} variant="venue" />
        ) : filteredVenues.length === 0 ? (
          <div className="border border-[#C59B27]/35 bg-[#FFFDF9] p-12 text-center max-w-xl mx-auto space-y-4 rounded-2xl">
            <h2 className="font-serif text-3xl text-[#1E1614]">
              No exact venues match this combination
            </h2>
            <p className="text-sm text-[#5C4F47] leading-relaxed">
              Our concierge regularly arranges bespoke private buyouts beyond our
              public shortlist. Reset your filters or speak directly with our
              venue team.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#C59B27]/45 text-[#1E1614] hover:border-[#9E1B24] text-xs font-medium cursor-pointer rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  startInquiry({
                    location: filters.location,
                    guestCount: filters.guestCount,
                    theme: filters.theme,
                    interestedIn: filters.venueCategory
                      ? `Bespoke Sourcing: ${filters.venueCategory}`
                      : 'Bespoke Venue Sourcing',
                  })
                }
                className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer rounded-xl"
              >
                Request Bespoke Venue Sourcing
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              data-gsap-stagger
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8"
            >
              {paginatedVenues.map((venue) => {
              const isShortlisted = data.shortlistedVenueIds.includes(venue.id);
              return (
                <article
                  key={venue.id}
                  data-gsap-item
                  className="group bg-[#FFFDF9] border border-[#C59B27]/30 hover:border-[#9E1B24]/60 transition-colors duration-400 flex flex-col justify-between rounded-2xl"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EBE0]">
                      <SmartMediaSlider
                        coverImage={venue.imageUrl}
                        mediaGallery={venue.mediaGallery}
                        title={venue.name}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        deferOffscreenVideos
                        onSurfaceClick={() => openVenueModal(venue)}
                      />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVenueShortlist(venue.id);
                        }}
                        aria-label={
                          isShortlisted
                            ? `Remove ${venue.name} from shortlist`
                            : `Save ${venue.name} to shortlist`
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
                        <span className="truncate pr-2 text-[#F3DF99]">
                          {venue.category}
                        </span>
                        {venue.featured && (
                          <span className="text-[11px] tracking-[0.12em] text-[#FFFDF9] shrink-0">
                            Signature
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openVenueModal(venue)}
                      className="text-left block w-full p-6 space-y-3 cursor-pointer focus-visible:outline-none rounded-xl"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5C4F47]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                          <span className="truncate">{venue.location}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums shrink-0 text-[#1E1614] font-medium">
                          <Star className="w-3.5 h-3.5 text-[#C59B27] fill-[#C59B27]" />
                          {venue.rating.toFixed(1)}
                        </span>
                      </div>

                      <h2 className="font-serif text-2xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-snug">
                        {venue.name}
                      </h2>

                      <p className="text-sm text-[#5C4F47] leading-relaxed line-clamp-2">
                        {venue.description}
                      </p>
                    </button>
                  </div>

                  <div className="px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-[11px] text-[#5C4F47] flex items-center gap-1.5 tabular-nums">
                        <Users className="w-3 h-3 text-[#C59B27]" />
                        {venue.guestCapacity}
                      </p>
                      <p className="font-serif text-xl text-[#1E1614] tabular-nums">
                        ₹{venue.startingPrice} Lakhs{' '}
                        <span className="font-sans text-[11px] text-[#5C4F47]">
                          onwards
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openVenueModal(venue)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
                    >
                      <span>Inspect &amp; Enquire</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
            </div>

            <Pagination
              currentPage={currentPage}
              totalItems={filteredVenues.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
              itemLabel="Venues"
            />
          </>
        )}
      </section>

      {/* Venue Editorial Detail Modal + Inline CRM Enquire Now Form */}
      <AnimatePresence>
        {activeVenue && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeVenueModal}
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
                  onClick={() => toggleVenueShortlist(activeVenue.id)}
                  aria-label="Shortlist venue"
                  className={`w-10 h-10 flex items-center justify-center border transition-colors cursor-pointer rounded-xl ${
                    data.shortlistedVenueIds.includes(activeVenue.id)
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FFFDF9]/90 border-[#C59B27]/45 text-[#1E1614] hover:text-[#9E1B24]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      data.shortlistedVenueIds.includes(activeVenue.id)
                        ? 'fill-current'
                        : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={closeVenueModal}
                  aria-label="Close venue details"
                  className="w-10 h-10 flex items-center justify-center bg-[#FFFDF9]/90 border border-[#C59B27]/45 text-[#1E1614] hover:text-[#9E1B24] cursor-pointer rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 relative">
                  <MediaDetailStage
                    key={activeVenue.id}
                    coverImage={activeVenue.imageUrl}
                    title={activeVenue.name}
                    mediaGallery={activeVenue.mediaGallery}
                    aspectClass="aspect-[4/3] md:h-full md:min-h-[540px]"
                  />
                </div>
                <div className="md:col-span-7 p-6 sm:p-9 space-y-5">
                  <div className="space-y-2 pr-20">
                    <p className="text-xs text-[#9E1B24] font-medium tracking-[0.1em]">
                      {activeVenue.category} · {activeVenue.location}
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] leading-tight">
                      {activeVenue.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C4F47] tabular-nums pt-1">
                      <span>{activeVenue.guestCapacity}</span>
                      <span aria-hidden="true">·</span>
                      <span>Starting ₹{activeVenue.startingPrice} Lakhs</span>
                      <span aria-hidden="true">·</span>
                      <span>Rating {activeVenue.rating.toFixed(1)} / 5.0</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#5C4F47] leading-relaxed">
                    {activeVenue.description}
                  </p>

                  <div className="pt-3 border-t border-[#C59B27]/30 space-y-2.5">
                    <p className="text-xs font-medium tracking-[0.08em] text-[#9E1B24]">
                      Venue Amenities &amp; Hospitality Highlights
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#1E1614]/85">
                      {activeVenue.amenities.map((amenity) => (
                        <li key={amenity} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#9E1B24] shrink-0 mt-0.5" />
                          <span>{amenity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[#C59B27]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C4F47]">
                    <div>
                      Ideal Celebration Aesthetics:{' '}
                      <span className="text-[#1E1614] font-medium">
                        {activeVenue.themes.join(' · ')}
                      </span>
                    </div>
                  </div>

                  {/* Inline Enquire Now CRM Form */}
                  <div className="pt-4 border-t border-[#C59B27]/35 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-xl text-[#1E1614]">
                        Enquire Now · Direct Venue Desk
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const v = activeVenue;
                          closeVenueModal();
                          startInquiry({
                            interestedIn: v.name,
                            location: v.location,
                            theme: v.themes[0],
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
                            Enquiry logged for {activeVenue.name}
                          </span>
                        </p>
                        <p className="text-[#5C4F47]">
                          Our venue concierge has received your request in our
                          CRM and will share buyout availability and floor plans
                          shortly.
                        </p>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleInlineVenueEnquiry}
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
                          placeholder="Preferred dates, room count, or special notes..."
                          className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                          <a
                            href={buildWhatsAppUrl(
                              data.brand.whatsappNumber?.trim() ||
                                DEFAULT_CONCIERGE_WHATSAPP,
                              buildPublicEnquiryMessage({
                                itemName: activeVenue.name,
                                itemDetail:
                                  activeVenue.location || activeVenue.category,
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
                              onClick={closeVenueModal}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
