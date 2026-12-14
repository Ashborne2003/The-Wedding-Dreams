'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  BedDouble,
  ExternalLink,
  MapPin,
  Scale,
  Sparkles,
  Users,
  Utensils,
  Wine,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { useShortlist } from '@/components/ShortlistProvider';
import { PartnerApplication, Venue } from '@/lib/twd-types';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

interface VenueComparisonSpecs {
  rooms: string;
  cateringPolicy: string;
  decorPolicy: string;
  alcoholPolicy: string;
}

function extractVenueSpecs(
  venue: Venue,
  partnerApps: PartnerApplication[]
): VenueComparisonSpecs {
  const matchedApp = partnerApps.find(
    (app) => app.publishedListingId === venue.id && app.venueOnboardingDetails
  );
  const details = matchedApp?.venueOnboardingDetails;

  const combinedText = `${venue.description} ${(venue.amenities || []).join(' ')}`;

  // Rooms / Suites
  let rooms = 'On Request';
  if (details?.roomInventory?.trim()) {
    rooms = details.roomInventory.trim();
  } else {
    const roomMatch = combinedText.match(/(\d+\+?\s*(?:rooms?|suites?|keys?))/i);
    if (roomMatch) {
      rooms = roomMatch[1];
    }
  }

  // Catering policy
  let cateringPolicy = 'On Request';
  if (details?.cateringPolicy?.trim()) {
    cateringPolicy = details.cateringPolicy.trim();
  } else {
    const cateringAmenity = venue.amenities?.find((a) =>
      /cater|kitchen|culinary|in-house food/i.test(a)
    );
    if (cateringAmenity) cateringPolicy = cateringAmenity;
  }

  // Decor policy
  let decorPolicy = 'On Request';
  const detailDecor = details?.decorAndAlcoholPolicies?.find((p) =>
    /decor|mandap|scenography|panel|outside/i.test(p)
  );
  if (detailDecor) {
    decorPolicy = detailDecor;
  } else {
    const decorAmenity = venue.amenities?.find((a) =>
      /decor|mandap|scenography|panel/i.test(a)
    );
    if (decorAmenity) decorPolicy = decorAmenity;
  }

  // Alcohol policy
  let alcoholPolicy = 'On Request';
  const detailAlcohol = details?.decorAndAlcoholPolicies?.find((p) =>
    /alcohol|bar|liquor|byob|corkage/i.test(p)
  );
  if (detailAlcohol) {
    alcoholPolicy = detailAlcohol;
  } else {
    const alcoholAmenity = venue.amenities?.find((a) =>
      /alcohol|bar|liquor|byob|corkage/i.test(a)
    );
    if (alcoholAmenity) alcoholPolicy = alcoholAmenity;
  }

  return {
    rooms,
    cateringPolicy,
    decorPolicy,
    alcoholPolicy,
  };
}

export function VenueCompareModal() {
  const { data } = useTWDData();
  const {
    compareVenueIds,
    isCompareOpen,
    closeCompare,
    toggleCompareVenue,
    clearCompare,
  } = useShortlist();

  const comparedVenues = useMemo(
    () =>
      compareVenueIds
        .map((id) => data.venues.find((v) => v.id === id))
        .filter((v): v is Venue => Boolean(v))
        .slice(0, 3),
    [compareVenueIds, data.venues]
  );

  const conciergePhone =
    data.brand.whatsappNumber?.trim() || DEFAULT_CONCIERGE_WHATSAPP;

  return (
    <AnimatePresence>
      {isCompareOpen && comparedVenues.length >= 2 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeCompare}
          className="fixed inset-0 z-[60] bg-[#1E1614]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Compare Shortlisted Venues"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="w-full max-w-5xl max-h-[90vh] bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 sm:py-5 bg-[#F3EBE0] border-b border-[#C59B27]/35 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A1620] font-medium inline-flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Side-by-Side Comparison</span>
                </p>
                <h2 className="font-serif text-xl sm:text-2xl text-[#1E1614] mt-0.5">
                  Compare Venues ({comparedVenues.length} of 3)
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={clearCompare}
                  className="text-xs text-[#5C4F47] hover:text-[#7A1620] underline underline-offset-4 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={closeCompare}
                  aria-label="Close venue comparison"
                  className="w-9 h-9 rounded-xl border border-[#C59B27]/45 bg-[#FFFDF9] flex items-center justify-center text-[#1E1614] hover:text-[#7A1620] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Comparison Table */}
            <div
              data-lenis-prevent
              className="flex-1 overflow-auto overscroll-contain p-4 sm:p-6"
            >
              <div className="min-w-[640px]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="align-top">
                      <th className="w-44 p-3 text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold border-b border-[#C59B27]/30">
                        Venue Details
                      </th>
                      {comparedVenues.map((venue) => {
                        const cover =
                          venue.imageUrl ||
                          venue.mediaGallery?.find((m) => m.type === 'image')
                            ?.url ||
                          '/images/hero-destination-palace.jpg';
                        return (
                          <th
                            key={venue.id}
                            className="p-3 border-b border-[#C59B27]/30 align-top"
                          >
                            <div className="relative rounded-xl overflow-hidden border border-[#C59B27]/35 bg-[#FFFDF9]">
                              <div className="relative aspect-[16/10] w-full bg-[#F3EBE0]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={cover}
                                  alt={venue.name}
                                  className="w-full h-full object-cover"
                                />
                                {comparedVenues.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleCompareVenue(venue.id)}
                                    aria-label={`Remove ${venue.name} from comparison`}
                                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#1E1614]/75 text-[#FBF7F0] flex items-center justify-center hover:bg-[#7A1620] cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="p-3 space-y-1">
                                <span className="inline-block text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-medium">
                                  {venue.category}
                                </span>
                                <p className="font-serif text-lg text-[#1E1614] leading-snug">
                                  {venue.name}
                                </p>
                                <p className="text-xs text-[#5C4F47] inline-flex items-center gap-1 font-normal">
                                  <MapPin className="w-3 h-3 text-[#C59B27] shrink-0" />
                                  <span>{venue.location}</span>
                                </p>
                              </div>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C59B27]/20 text-xs sm:text-sm">
                    <tr>
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        <span className="inline-flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#C59B27]" />
                          Guest Capacity
                        </span>
                      </td>
                      {comparedVenues.map((venue) => (
                        <td
                          key={venue.id}
                          className="p-3.5 font-medium text-[#1E1614]"
                        >
                          {venue.guestCapacity || `${venue.minGuests}–${venue.maxGuests} Guests`}
                        </td>
                      ))}
                    </tr>

                    <tr className="bg-[#FFFDF9]/70">
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        <span className="inline-flex items-center gap-2">
                          <BedDouble className="w-4 h-4 text-[#C59B27]" />
                          Total Rooms / Suites
                        </span>
                      </td>
                      {comparedVenues.map((venue) => {
                        const specs = extractVenueSpecs(
                          venue,
                          data.partnerApplications
                        );
                        return (
                          <td key={venue.id} className="p-3.5 text-[#1E1614]">
                            {specs.rooms}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        Starting Price
                      </td>
                      {comparedVenues.map((venue) => (
                        <td
                          key={venue.id}
                          className="p-3.5 font-serif text-base text-[#7A1620] font-semibold"
                        >
                          ₹{venue.startingPrice} Lakhs{' '}
                          <span className="font-sans text-[11px] font-normal text-[#5C4F47]">
                            onwards
                          </span>
                        </td>
                      ))}
                    </tr>

                    <tr className="bg-[#FFFDF9]/70">
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        <span className="inline-flex items-center gap-2">
                          <Utensils className="w-4 h-4 text-[#C59B27]" />
                          Catering Policy
                        </span>
                      </td>
                      {comparedVenues.map((venue) => {
                        const specs = extractVenueSpecs(
                          venue,
                          data.partnerApplications
                        );
                        return (
                          <td key={venue.id} className="p-3.5 text-[#1E1614]">
                            {specs.cateringPolicy}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        <span className="inline-flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#C59B27]" />
                          Decor Policy
                        </span>
                      </td>
                      {comparedVenues.map((venue) => {
                        const specs = extractVenueSpecs(
                          venue,
                          data.partnerApplications
                        );
                        return (
                          <td key={venue.id} className="p-3.5 text-[#1E1614]">
                            {specs.decorPolicy}
                          </td>
                        );
                      })}
                    </tr>

                    <tr className="bg-[#FFFDF9]/70">
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        <span className="inline-flex items-center gap-2">
                          <Wine className="w-4 h-4 text-[#C59B27]" />
                          Alcohol Policy
                        </span>
                      </td>
                      {comparedVenues.map((venue) => {
                        const specs = extractVenueSpecs(
                          venue,
                          data.partnerApplications
                        );
                        return (
                          <td key={venue.id} className="p-3.5 text-[#1E1614]">
                            {specs.alcoholPolicy}
                          </td>
                        );
                      })}
                    </tr>

                    <tr>
                      <td className="p-3.5 font-medium text-[#5C4F47]">
                        Next Steps
                      </td>
                      {comparedVenues.map((venue) => {
                        const waUrl = buildWhatsAppUrl(
                          conciergePhone,
                          buildPublicEnquiryMessage({
                            itemName: venue.name,
                            itemDetail: `${venue.location} · ${venue.category}`,
                          })
                        );
                        return (
                          <td key={venue.id} className="p-3.5">
                            <div className="flex flex-col gap-2">
                              <Link
                                href={`/venues?venue=${encodeURIComponent(venue.id)}`}
                                onClick={closeCompare}
                                className="h-9 px-3 rounded-xl border border-[#C59B27]/55 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <span>View Venue</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-3 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5 text-[#F3DF99]" />
                                <span>Inquire on WhatsApp</span>
                              </a>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
