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

const SHORTLIST_STORAGE_KEY = 'twd_shortlist';

export interface ShortlistItem {
  id: string;
  type: 'venue' | 'vendor';
  name: string;
  location: string;
  category: string;
  image: string;
}

interface ShortlistContextValue {
  items: ShortlistItem[];
  totalCount: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  removeItem: (type: 'venue' | 'vendor', id: string) => void;
  clearAll: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const {
    data,
    toggleVenueShortlist,
    toggleVendorShortlist,
  } = useTWDData();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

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
