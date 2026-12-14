'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Flower2,
  Heart,
  MapPin,
  Star,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { VENDOR_CATEGORIES, Vendor, VendorCategory } from '@/lib/twd-types';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { FadeContent } from '@/components/FadeContent';
import { DirectoryCardSkeletonGrid } from '@/components/ui/LuxurySkeletons';

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function FeaturedVendorsStrip() {
  const {
    data,
    cloudStatus,
    vendorCategories,
    applyShortlistAndNavigate,
    toggleVendorShortlist,
  } = useTWDData();
  const isFetchingVendors = cloudStatus.connectionState === 'syncing';
  const [selectedCategory, setSelectedCategory] = useState<
    VendorCategory | 'ALL'
  >('ALL');

  const previewVendors = useMemo(() => {
    const published = data.vendors.filter((v) => v.isPublished !== false);
    if (selectedCategory === 'ALL') {
      // Pick top featured vendor across diverse categories for an editorial strip of 6
      const seenCategories = new Set<string>();
      const curated: Vendor[] = [];
      for (const v of published) {
        if (v.featured && !seenCategories.has(v.category)) {
          seenCategories.add(v.category);
          curated.push(v);
        }
        if (curated.length >= 6) break;
      }
      return curated.length > 0 ? curated : published.slice(0, 6);
    }

    return published
      .filter((v) => v.category === selectedCategory)
      .slice(0, 6);
  }, [data.vendors, selectedCategory]);

  const handleOpenVendorsDirectory = (category?: VendorCategory) => {
    applyShortlistAndNavigate(
      {
        location: '',
        venueCategory: '',
        vendorCategory:
          category ?? (selectedCategory === 'ALL' ? '' : selectedCategory),
        vendorSubCategory: '',
        guestCount: '',
        theme: '',
        searchQuery: '',
        featuredOnly: false,
        shortlistedOnly: false,
      },
      'vendors'
    );
  };

  const handleInspectVendor = (vendor: Vendor) => {
    applyShortlistAndNavigate(
      {
        location: '',
        venueCategory: '',
        vendorCategory: vendor.category,
        vendorSubCategory: '',
        guestCount: '',
        theme: '',
        searchQuery: vendor.name,
        featuredOnly: false,
        shortlistedOnly: false,
      },
      'vendors'
    );
  };

  return (
    <section
      aria-labelledby="featured-vendors-heading"
      className="bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/30 py-20 lg:py-28"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        {/* Section Header */}
        <FadeContent
          effect="mist"
          duration={1.8}
          ease="power2.out"
          stagger={0.1}
          threshold={0.1}
          once={true}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
        >
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
              <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.6} />
              <span>
                14-Category Empaneled Guild · {data.vendors.length} Verified
                Specialists
              </span>
            </div>
            <h2
              id="featured-vendors-heading"
              className="font-serif text-[clamp(2.25rem,3.8vw,3.35rem)] leading-[1.08] font-normal text-[#1E1614]"
            >
              Featured Wedding{' '}
              <span className="italic text-[#9E1B24]">
                Vendors &amp; Artisans
              </span>
            </h2>
          </div>

          <MagneticButton
            type="button"
            onClick={() => handleOpenVendorsDirectory()}
            className="group inline-flex items-center gap-2 px-5 py-3 border border-[#9E1B24] bg-transparent hover:bg-[#9E1B24] text-[#9E1B24] hover:text-[#FFFDF9] text-xs font-medium tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
          >
            <span>
              {selectedCategory === 'ALL'
                ? 'View All Vendors'
                : `View All ${selectedCategory}`}
            </span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </MagneticButton>
        </FadeContent>

        {/* Scrollable Quick-Filter Buttons for all 14 Categories */}
        <div
          role="tablist"
          aria-label="Filter featured vendors by category"
          className="flex items-center gap-2 overflow-x-auto pb-2 -mx-5 px-5 sm:mx-0 sm:px-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'ALL'}
            onClick={() => setSelectedCategory('ALL')}
            className={`px-4 py-2 text-xs tracking-wide border transition-colors cursor-pointer whitespace-nowrap shrink-0 rounded-xl ${
              selectedCategory === 'ALL'
                ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                : 'border-[#C59B27]/35 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24]'
            }`}
          >
            All {vendorCategories.length} Categories
          </button>

          {vendorCategories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 text-xs tracking-wide border transition-colors cursor-pointer whitespace-nowrap shrink-0 rounded-xl ${
                  active
                    ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                    : 'border-[#C59B27]/35 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Preview Grid */}
        {isFetchingVendors ? (
          <DirectoryCardSkeletonGrid
            count={6}
            variant="vendor"
            aspectClass="aspect-[16/10]"
            gridClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          />
        ) : (
          <FadeContent
            effect="mist"
            duration={1.8}
            ease="power2.out"
            stagger={0.1}
            threshold={0.1}
            once={true}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {previewVendors.map((vendor) => {
            const isShortlisted = data.shortlistedVendorIds.includes(vendor.id);
            return (
              <article
                key={vendor.id}
                className="group bg-[#FFFDF9] border border-[#C59B27]/30 hover:border-[#9E1B24]/60 transition-colors duration-400 flex flex-col justify-between rounded-2xl"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3EBE0]">
                    <SmartMediaSlider
                      coverImage={vendor.imageUrl}
                      mediaGallery={vendor.mediaGallery}
                      title={vendor.name}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      onSurfaceClick={() => handleInspectVendor(vendor)}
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
                      className={`absolute top-3 right-3 z-20 w-9 h-9 flex items-center justify-center border transition-colors cursor-pointer rounded-xl ${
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

                    <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between text-xs text-[#FFFDF9]">
                      <span className="text-[#F3DF99] truncate pr-2">
                        {vendor.category}
                      </span>
                      <span className="tabular-nums text-[#FFFDF9]/90 shrink-0">
                        {vendor.experienceYears} yrs
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleInspectVendor(vendor)}
                    className="p-5 sm:p-6 space-y-2.5 text-left block w-full cursor-pointer focus-visible:outline-none rounded-xl"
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

                    <h3 className="font-serif text-2xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-snug line-clamp-1">
                      {vendor.name}
                    </h3>

                    <p className="text-xs text-[#9E1B24]/90 truncate">
                      {vendor.subCategories.slice(0, 3).join(' · ')}
                    </p>

                    <p className="text-sm text-[#5C4F47] leading-relaxed line-clamp-2">
                      {vendor.description}
                    </p>
                  </button>
                </div>

                <div className="px-5 sm:px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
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
                    onClick={() => handleInspectVendor(vendor)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
          </FadeContent>
        )}
      </div>
    </section>
  );
}
