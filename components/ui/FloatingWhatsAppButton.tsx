'use client';

import React, { useSyncExternalStore } from 'react';
import { MessageCircle } from 'lucide-react';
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
    <a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Enquiry with The Wedding Dreams Concierge"
      className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-[#1E1614] hover:bg-[#9E1B24] text-[#FFFDF9] border border-[#C59B27]/80 shadow-[0_14px_34px_-10px_rgba(30,22,20,0.45)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
    >
      <span className="w-7 h-7 rounded-full bg-[#25D366]/18 border border-[#25D366]/55 flex items-center justify-center shrink-0">
        <MessageCircle
          className="w-4 h-4 text-[#25D366] group-hover:text-[#F3DF99] transition-colors"
          strokeWidth={2}
        />
      </span>
      <span className="text-xs font-medium tracking-[0.03em] whitespace-nowrap">
        WhatsApp Enquiry
      </span>
    </a>
  );
}
