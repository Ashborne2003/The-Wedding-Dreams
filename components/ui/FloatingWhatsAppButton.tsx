'use client';

import React, { useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  buildPublicEnquiryMessage,
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';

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
  const { data, activeView } = useTWDData();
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

  const phone = data.brand.whatsappNumber?.trim() || DEFAULT_CONCIERGE_WHATSAPP;
  const message = buildPublicEnquiryMessage(browserHref || undefined);
  const waHref = buildWhatsAppUrl(phone, message);

  return (
    <motion.a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact The Wedding Dreams Concierge on WhatsApp"
      animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
      className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_14px_34px_-10px_rgba(30,22,20,0.45)] transition-colors duration-200 hover:bg-[#1FBE5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-8 w-8 fill-current"
      >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.1-.198.05-.372-.025-.521-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.002-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.83 9.83 0 012.893 6.994c-.002 5.45-4.436 9.884-9.886 9.884m8.41-18.295A11.815 11.815 0 0012.052 0C5.495 0 .16 5.335.157 11.893c0 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 005.684 1.447h.005c6.557 0 11.893-5.335 11.896-11.893a11.821 11.821 0 00-3.485-8.411" />
      </svg>
    </motion.a>
  );
}
