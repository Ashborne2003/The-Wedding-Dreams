'use client';

import React, { useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

function subscribeUrl(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', listener);
  return () => window.removeEventListener('popstate', listener);
}

function getClientHref(): string {
  if (typeof window === 'undefined') return '';
  return window.location.href;
}

function getServerHref(): string {
  return '';
}

export function FloatingWhatsAppButton() {
  const { data, activeView, focusedEntity } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const browserHref = useSyncExternalStore(
    subscribeUrl,
    getClientHref,
    getServerHref
  );

  // Never render inside the hidden Admin Portal
  if (activeView === 'admin') {
    return null;
  }

  let itemName: string | undefined;
  let itemDetail: string | undefined;

  if (focusedEntity?.type === 'venue') {
    const venue = data.venues.find((v) => v.id === focusedEntity.id);
    if (venue) {
      itemName = venue.name;
      itemDetail = venue.location || venue.category;
    }
  } else if (focusedEntity?.type === 'vendor') {
    const vendor = data.vendors.find((v) => v.id === focusedEntity.id);
    if (vendor) {
      itemName = vendor.name;
      itemDetail = vendor.category || vendor.location;
    }
  }

  const phone = data.brand.whatsappNumber?.trim() || DEFAULT_CONCIERGE_WHATSAPP;
  const message = buildPublicEnquiryMessage({
    pageUrl: browserHref || undefined,
    itemName,
    itemDetail,
  });
  const waHref = buildWhatsAppUrl(phone, message);

  return (
    <motion.a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact The Wedding Dreams® Concierge on WhatsApp"
      animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
      className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_14px_34px_-10px_rgba(30,22,20,0.45)] transition-colors duration-200 hover:bg-[#1FBE5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
    >
      <WhatsAppIcon className="h-8 w-8" />
    </motion.a>
  );
}
