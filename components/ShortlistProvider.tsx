'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';

const SHORTLIST_STORAGE_KEY = 'twd_shortlist';

export interface ShortlistItem {
  id: string;
  type: 'venue' | 'vendor';
  name: string;
  location: string;
  category: string;
  image: string;
  startingPrice?: number;
  priceUnit?: string;
}

interface ShortlistContextValue {
  items: ShortlistItem[];
  totalCount: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  removeItem: (type: 'venue' | 'vendor', id: string) => void;
  clearAll: () => void;
  getShareUrl: () => string;
  getShortlistWhatsAppUrl: (shareUrl?: string) => string;
  compareVenueIds: string[];
  isCompareOpen: boolean;
  toggleCompareVenue: (venueId: string) => void;
  openCompare: (venueIds?: string[]) => void;
  closeCompare: () => void;
  clearCompare: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const {
    data,
    toggleVenueShortlist,
    toggleVendorShortlist,
    showToast,
  } = useTWDData();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [compareVenueIds, setCompareVenueIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const items = useMemo<ShortlistItem[]>(() => {
    const venueItems: ShortlistItem[] = data.shortlistedVenueIds
      .map((id) => data.venues.find((v) => v.id === id))
      .filter((v): v is NonNullable<typeof v> => Boolean(v))
      .map((v) => ({
        id: v.id,
        type: 'venue',
        name: v.name,
        location: v.location,
        category: v.category,
        startingPrice: v.startingPrice,
        image:
          v.imageUrl ||
          v.mediaGallery?.find((m) => m.type === 'image')?.url ||
          '/images/hero-destination-palace.jpg',
      }));

    const vendorItems: ShortlistItem[] = data.shortlistedVendorIds
      .map((id) => data.vendors.find((v) => v.id === id))
      .filter((v): v is NonNullable<typeof v> => Boolean(v))
      .map((v) => ({
        id: v.id,
        type: 'vendor',
        name: v.name,
        location: v.location,
        category: v.category,
        startingPrice: v.startingPrice,
        priceUnit: v.priceUnit,
        image:
          v.imageUrl ||
          v.mediaGallery?.find((m) => m.type === 'image')?.url ||
          '/images/scenography-mandap.jpg',
      }));

    return [...venueItems, ...vendorItems];
  }, [
    data.shortlistedVenueIds,
    data.shortlistedVendorIds,
    data.venues,
    data.vendors,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const removeItem = useCallback(
    (type: 'venue' | 'vendor', id: string) => {
      if (type === 'venue') {
        if (data.shortlistedVenueIds.includes(id)) {
          toggleVenueShortlist(id);
        }
      } else if (data.shortlistedVendorIds.includes(id)) {
        toggleVendorShortlist(id);
      }
    },
    [
      data.shortlistedVenueIds,
      data.shortlistedVendorIds,
      toggleVenueShortlist,
      toggleVendorShortlist,
    ]
  );

  const clearAll = useCallback(() => {
    for (const id of data.shortlistedVenueIds) {
      toggleVenueShortlist(id);
    }
    for (const id of data.shortlistedVendorIds) {
      toggleVendorShortlist(id);
    }
  }, [
    data.shortlistedVenueIds,
    data.shortlistedVendorIds,
    toggleVenueShortlist,
    toggleVendorShortlist,
  ]);

  const getShareUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (data.shortlistedVenueIds.length > 0) {
      params.set('venues', data.shortlistedVenueIds.join(','));
    }
    if (data.shortlistedVendorIds.length > 0) {
      params.set('vendors', data.shortlistedVendorIds.join(','));
    }
    const qs = params.toString();
    const path = qs ? `/shortlist?${qs}` : '/shortlist';
    if (typeof window !== 'undefined' && window.location.origin) {
      return `${window.location.origin}${path}`;
    }
    return `https://theweddingdreams.co.in${path}`;
  }, [data.shortlistedVenueIds, data.shortlistedVendorIds]);

  const getShortlistWhatsAppUrl = useCallback(
    (customShareUrl?: string) => {
      const conciergePhone =
        data.brand.whatsappNumber?.trim() || DEFAULT_CONCIERGE_WHATSAPP;
      const venueLines = items
        .filter((i) => i.type === 'venue')
        .map(
          (v, idx) =>
            `${idx + 1}. ${v.name} — ${v.location} (Starting ₹${v.startingPrice ?? 'On Request'} Lakhs)`
        );
      const vendorLines = items
        .filter((i) => i.type === 'vendor')
        .map((v, idx) => `${idx + 1}. ${v.name} — ${v.category}`);

      const sections: string[] = [
        'Hi Team The Wedding Dreams®, we shortlisted these options on your website and would love to discuss availability & pricing:',
      ];

      if (venueLines.length > 0) {
        sections.push(`*Shortlisted Venues:*\n${venueLines.join('\n')}`);
      }
      if (vendorLines.length > 0) {
        sections.push(`*Shortlisted Artisans & Vendors:*\n${vendorLines.join('\n')}`);
      }
      const urlToInclude = customShareUrl || getShareUrl();
      if (urlToInclude) {
        sections.push(`*Shared Shortlist Link:* ${urlToInclude}`);
      }

      return buildWhatsAppUrl(conciergePhone, sections.join('\n\n'));
    },
    [data.brand.whatsappNumber, getShareUrl, items]
  );

  const toggleCompareVenue = useCallback(
    (venueId: string) => {
      setCompareVenueIds((prev) => {
        if (prev.includes(venueId)) {
          return prev.filter((id) => id !== venueId);
        }
        if (prev.length >= 3) {
          showToast('You can compare up to 3 venues side-by-side.');
          return prev;
        }
        return [...prev, venueId];
      });
    },
    [showToast]
  );

  const openCompare = useCallback(
    (venueIds?: string[]) => {
      if (venueIds && venueIds.length > 0) {
        setCompareVenueIds(venueIds.slice(0, 3));
      }
      setIsCompareOpen(true);
    },
    []
  );

  const closeCompare = useCallback(() => setIsCompareOpen(false), []);
  const clearCompare = useCallback(() => {
    setCompareVenueIds([]);
    setIsCompareOpen(false);
  }, []);

  return (
    <ShortlistContext.Provider
      value={{
        items,
        totalCount: items.length,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        removeItem,
        clearAll,
        getShareUrl,
        getShortlistWhatsAppUrl,
        compareVenueIds,
        isCompareOpen,
        toggleCompareVenue,
        openCompare,
        closeCompare,
        clearCompare,
      }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) {
    throw new Error('useShortlist must be used within a ShortlistProvider');
  }
  return ctx;
}
