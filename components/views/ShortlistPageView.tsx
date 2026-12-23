'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookmarkPlus,
  ExternalLink,
  Heart,
  MapPin,
  Scale,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { useShortlist } from '@/components/ShortlistProvider';
import { Venue, Vendor } from '@/lib/twd-types';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

export function ShortlistPageView() {
  const searchParams = useSearchParams();
  const {
    data,
    toggleVenueShortlist,
    toggleVendorShortlist,
    showToast,
  } = useTWDData();
  const { openCompare } = useShortlist();

  const urlVenueIds = useMemo(() => {
    const raw = searchParams.get('venues');
    if (!raw) return [];
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  const urlVendorIds = useMemo(() => {
    const raw = searchParams.get('vendors');
    if (!raw) return [];
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  const isSharedView = urlVenueIds.length > 0 || urlVendorIds.length > 0;

  const activeVenueIds = isSharedView ? urlVenueIds : data.shortlistedVenueIds;
  const activeVendorIds = isSharedView ? urlVendorIds : data.shortlistedVendorIds;

  const venues = useMemo(
    () =>
      activeVenueIds
        .map((id) => data.venues.find((v) => v.id === id))
        .filter((v): v is Venue => Boolean(v)),
    [activeVenueIds, data.venues]
  );

  const vendors = useMemo(
    () =>
      activeVendorIds
        .map((id) => data.vendors.find((v) => v.id === id))
        .filter((v): v is Vendor => Boolean(v)),
    [activeVendorIds, data.vendors]
  );

  const totalCount = venues.length + vendors.length;

  const conciergePhone =
    data.brand.whatsappNumber?.trim() || DEFAULT_CONCIERGE_WHATSAPP;

  const shareUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (venues.length > 0) {
      params.set('venues', venues.map((v) => v.id).join(','));
    }
    if (vendors.length > 0) {
      params.set('vendors', vendors.map((v) => v.id).join(','));
    }
    const qs = params.toString();
    const path = qs ? `/shortlist?${qs}` : '/shortlist';
    if (typeof window !== 'undefined' && window.location.origin) {
      return `${window.location.origin}${path}`;
    }
    return `https://theweddingdreams.co.in${path}`;
  }, [venues, vendors]);

  const whatsappBriefUrl = useMemo(() => {
    const venueLines = venues.map(
      (v, idx) =>
        `${idx + 1}. ${v.name} — ${v.location} (Starting ₹${v.startingPrice} Lakhs)`
    );
    const vendorLines = vendors.map(
      (v, idx) => `${idx + 1}. ${v.name} — ${v.category}`
    );

    const sections: string[] = [
      'Hi Team The Wedding Dreams®, we shortlisted these options on your website and would love to discuss availability & pricing:',
    ];
    if (venueLines.length > 0) {
      sections.push(`*Shortlisted Venues:*\n${venueLines.join('\n')}`);
    }
    if (vendorLines.length > 0) {
      sections.push(`*Shortlisted Artisans & Vendors:*\n${vendorLines.join('\n')}`);
    }
    if (shareUrl) {
      sections.push(`*Shared Shortlist Link:* ${shareUrl}`);
    }
    return buildWhatsAppUrl(conciergePhone, sections.join('\n\n'));
  }, [conciergePhone, shareUrl, vendors, venues]);

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Our Wedding Shortlist · The Wedding Dreams®',
          text: 'Explore our shortlisted venues & artisans on The Wedding Dreams®:',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shortlist link copied! Share it with family.');
    } catch {
      showToast('Unable to copy link automatically.');
    }
  };

  const hasUnsavedSharedItems =
    isSharedView &&
    (venues.some((v) => !data.shortlistedVenueIds.includes(v.id)) ||
      vendors.some((v) => !data.shortlistedVendorIds.includes(v.id)));

  const handleSaveSharedToLocal = () => {
    let added = 0;
    venues.forEach((v) => {
      if (!data.shortlistedVenueIds.includes(v.id)) {
        toggleVenueShortlist(v.id);
        added++;
      }
    });
    vendors.forEach((v) => {
      if (!data.shortlistedVendorIds.includes(v.id)) {
        toggleVendorShortlist(v.id);
        added++;
      }
    });
    if (added > 0) {
      showToast(`Saved ${added} shortlisted item${added > 1 ? 's' : ''} to your device.`);
    }
  };

  return (
    <main className="min-h-screen bg-[#FBF7F0] text-[#1E1614] py-12 sm:py-20 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#7A1620] hover:text-[#1E1614] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/venues"
              className="text-xs uppercase tracking-[0.14em] text-[#5C4F47] hover:text-[#7A1620] transition-colors"
            >
              Browse Venues
            </Link>
            <span className="text-[#C59B27]/50">·</span>
            <Link
              href="/vendors"
              className="text-xs uppercase tracking-[0.14em] text-[#5C4F47] hover:text-[#7A1620] transition-colors"
            >
              Browse Artisans
            </Link>
          </div>
        </div>

        {/* Header & Action Bar */}
        <header className="bg-[#F3EBE0] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-medium inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
              <span>
                {isSharedView
                  ? 'Shared Family Wedding Shortlist'
                  : 'Your Curated Wedding Shortlist'}
              </span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
              Shortlisted Selections ({totalCount})
            </h1>
            <p className="text-xs sm:text-sm text-[#5C4F47] max-w-2xl">
              Review your handpicked palaces, estates, and wedding artisans
              together, compare venues side-by-side, or send the complete brief
              to our planners on WhatsApp.
            </p>
          </div>

          {totalCount > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {hasUnsavedSharedItems && (
                <button
                  type="button"
                  onClick={handleSaveSharedToLocal}
                  className="h-10 px-4 rounded-xl border border-[#C59B27]/65 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Save to My Shortlist</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                className="h-10 px-4 rounded-xl border border-[#C59B27]/65 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Share Shortlist</span>
              </button>

              {venues.length >= 2 && (
                <button
                  type="button"
                  onClick={() => openCompare(venues.slice(0, 3).map((v) => v.id))}
                  className="h-10 px-4 rounded-xl border border-[#C59B27]/65 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Scale className="w-3.5 h-3.5 text-[#7A1620]" />
                  <span>Compare Venues ({Math.min(3, venues.length)})</span>
                </button>
              )}

              <a
                href={whatsappBriefUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7A1620] to-[#9E1B24] hover:from-[#5F1018] hover:to-[#7A1620] text-[#FBF7F0] border border-[#C59B27]/65 text-xs font-medium inline-flex items-center gap-2 transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#F3DF99]" />
                <span>Send Shortlist on WhatsApp</span>
              </a>
            </div>
          )}
        </header>

        {/* Empty State */}
        {totalCount === 0 ? (
          <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 rounded-2xl p-12 text-center space-y-4">
            <Heart className="w-10 h-10 text-[#C59B27] mx-auto" />
            <h2 className="font-serif text-2xl text-[#1E1614]">
              No Shortlisted Items Found
            </h2>
            <p className="text-sm text-[#5C4F47] max-w-md mx-auto">
              Explore our curated luxury wedding venues and artisans, tap the
              heart icon to shortlist your favorites, and share the link with
              your family.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/venues"
                className="h-10 px-5 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-2 transition-colors"
              >
                Explore Curated Venues
              </Link>
              <Link
                href="/vendors"
                className="h-10 px-5 rounded-xl border border-[#C59B27]/60 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium inline-flex items-center gap-2 transition-colors"
              >
                Explore Artisans
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Venues Section */}
            {venues.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#C59B27]/30 pb-3">
                  <h2 className="font-serif text-2xl text-[#1E1614]">
                    Shortlisted Venues ({venues.length})
                  </h2>
                  {venues.length >= 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        openCompare(venues.slice(0, 3).map((v) => v.id))
                      }
                      className="text-xs font-medium text-[#7A1620] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Compare Side-by-Side</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {venues.map((venue) => {
                    const cover =
                      venue.imageUrl ||
                      venue.mediaGallery?.find((m) => m.type === 'image')?.url ||
                      '/images/hero-destination-palace.jpg';
                    const waUrl = buildWhatsAppUrl(
                      conciergePhone,
                      buildPublicEnquiryMessage({
                        itemName: venue.name,
                        itemDetail: `${venue.location} · ${venue.category}`,
                      })
                    );
                    return (
                      <article
                        key={venue.id}
                        className="bg-[#FFFDF9] border border-[#C59B27]/35 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative aspect-[4/3] w-full bg-[#F3EBE0]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cover}
                              alt={venue.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#1E1614]/75 text-[#F3DF99] text-[10px] uppercase tracking-[0.14em]">
                              {venue.category}
                            </span>
                          </div>
                          <div className="p-5 space-y-2">
                            <p className="text-xs text-[#5C4F47] inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#7A1620]" />
                              <span>{venue.location}</span>
                            </p>
                            <h3 className="font-serif text-xl text-[#1E1614]">
                              {venue.name}
                            </h3>
                            <div className="flex items-center justify-between pt-1 text-xs text-[#5C4F47]">
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#C59B27]" />
                                {venue.guestCapacity}
                              </span>
                              <span className="font-serif text-base text-[#7A1620] font-semibold">
                                ₹{venue.startingPrice}L+
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                          <Link
                            href={`/venues?venue=${encodeURIComponent(venue.id)}`}
                            className="h-9 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <span>View Venue</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-[#F3DF99]" />
                            <span>Inquire</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Vendors Section */}
            {vendors.length > 0 && (
              <section className="space-y-5">
                <div className="border-b border-[#C59B27]/30 pb-3">
                  <h2 className="font-serif text-2xl text-[#1E1614]">
                    Shortlisted Artisans &amp; Vendors ({vendors.length})
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {vendors.map((vendor) => {
                    const cover =
                      vendor.imageUrl ||
                      vendor.mediaGallery?.find((m) => m.type === 'image')
                        ?.url ||
                      '/images/scenography-mandap.jpg';
                    const waUrl = buildWhatsAppUrl(
                      conciergePhone,
                      buildPublicEnquiryMessage({
                        itemName: vendor.name,
                        itemDetail: `${vendor.category} · ${vendor.location}`,
                      })
                    );
                    return (
                      <article
                        key={vendor.id}
                        className="bg-[#FFFDF9] border border-[#C59B27]/35 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative aspect-[4/3] w-full bg-[#F3EBE0]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cover}
                              alt={vendor.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#1E1614]/75 text-[#F3DF99] text-[10px] uppercase tracking-[0.14em]">
                              {vendor.category}
                            </span>
                          </div>
                          <div className="p-5 space-y-2">
                            <p className="text-xs text-[#5C4F47] inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#7A1620]" />
                              <span>{vendor.location}</span>
                            </p>
                            <h3 className="font-serif text-xl text-[#1E1614]">
                              {vendor.name}
                            </h3>
                            <p className="text-xs text-[#5C4F47]">
                              Starting ₹
                              {(vendor.startingPrice / 100000).toFixed(1)}L ·{' '}
                              {vendor.priceUnit}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                          <Link
                            href="/vendors"
                            className="h-9 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <span>View Artisan</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-[#F3DF99]" />
                            <span>Inquire</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
