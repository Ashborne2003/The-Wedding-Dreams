import { CRMLead } from '@/lib/twd-types';

export const DEFAULT_CONCIERGE_WHATSAPP = '919871211995';

/**
 * Normalizes a phone string into digits suitable for wa.me links.
 * Automatically prefixes India country code `91` for 10-digit numbers
 * (or 11-digit numbers starting with `0`).
 */
export function normalizeWhatsAppPhone(
  rawPhone: string | undefined | null
): string {
  const digits = (rawPhone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleaned = normalizeWhatsAppPhone(phone) || DEFAULT_CONCIERGE_WHATSAPP;
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export interface PublicEnquiryContext {
  pageUrl?: string;
  itemName?: string;
  itemDetail?: string;
}

export function buildPublicEnquiryMessage(
  input?: string | PublicEnquiryContext
): string {
  const ctx: PublicEnquiryContext =
    typeof input === 'string' ? { pageUrl: input } : input ?? {};

  if (ctx.itemName) {
    const detailPart = ctx.itemDetail ? ` (${ctx.itemDetail})` : '';
    return `Hi The Wedding Dreams®, I'm interested in ${ctx.itemName}${detailPart} for my upcoming wedding. Could you share availability and details?`;
  }

  const urlLine = ctx.pageUrl ? `\n\nReference Page: ${ctx.pageUrl}` : '';
  return `Hi The Wedding Dreams®, I'd love to plan my wedding with your atelier.${urlLine}`;
}

export interface WhatsAppCRMTemplate {
  id: string;
  label: string;
  buildMessage: (lead: CRMLead) => string;
}

export const WHATSAPP_CRM_TEMPLATES: WhatsAppCRMTemplate[] = [
  {
    id: 'welcome',
    label: 'Initial Welcome & Consultation',
    buildMessage: (lead) => {
      const couple = lead.coupleName || 'there';
      const destination = lead.location || 'your preferred destination';
      const dateStr = lead.eventDate || 'your upcoming dates';
      const budgetStr = lead.budgetRange || 'your envisioned scale';
      return (
        `Namaste ${couple},\n\n` +
        `Warm greetings from The Wedding Dreams® Atelier. Thank you for reaching out regarding your upcoming celebrations in ${destination} (${dateStr}, budget ${budgetStr}).\n\n` +
        `Our senior concierge has reviewed your brief (${lead.interestedIn || 'Wedding Planning'}). When would be a convenient time for a brief 15-minute discovery call this week?\n\n` +
        `Warm regards,\nThe Wedding Dreams® Concierge`
      );
    },
  },
  {
    id: 'proposal',
    label: 'Custom Wedding Proposal',
    buildMessage: (lead) => {
      const couple = lead.coupleName || 'there';
      const destination = lead.location || 'India';
      const dateStr = lead.eventDate || 'your celebration window';
      const budgetStr = lead.budgetRange || 'custom tier';
      return (
        `Namaste ${couple},\n\n` +
        `We have curated a bespoke wedding production proposal tailored for your celebration in ${destination} around ${dateStr} within the ${budgetStr} investment blueprint.\n\n` +
        `It covers venue buyout options, architectural floral scenography, hospitality logistics, and our empanelled artisan pairing. Shall we share the proposal PDF here on WhatsApp or walk you through it on a quick video call?\n\n` +
        `Warm regards,\nThe Wedding Dreams®`
      );
    },
  },
  {
    id: 'venue-shortlist',
    label: 'Venue Shortlist Follow-Up',
    buildMessage: (lead) => {
      const couple = lead.coupleName || 'there';
      const destination = lead.location || 'your destination';
      const dateStr = lead.eventDate || 'your preferred dates';
      return (
        `Namaste ${couple},\n\n` +
        `Checking in with a curated venue availability update for ${destination} for ${dateStr} (approx. ${lead.guestCount || 'your guest list'}, budget ${lead.budgetRange || 'tailored'}).\n\n` +
        `We have shortlisted 3 flagship properties with tentative date holds available. Would you like us to arrange private site recce visits this week?\n\n` +
        `Warm regards,\nThe Wedding Dreams® Venue Desk`
      );
    },
  },
  {
    id: 'thank-you',
    label: 'Post-Call Thank You',
    buildMessage: (lead) => {
      const couple = lead.coupleName || 'there';
      const destination = lead.location || 'your destination';
      const dateStr = lead.eventDate || 'your upcoming dates';
      return (
        `Namaste ${couple},\n\n` +
        `It was a pleasure speaking with you about your ${lead.theme || 'luxury'} wedding vision in ${destination} for ${dateStr} (${lead.budgetRange || 'bespoke scope'}).\n\n` +
        `Our studio team is refining your moodboard and venue allocation deck now and will share the next steps shortly. Please feel free to message us here anytime!\n\n` +
        `Warm regards,\nThe Wedding Dreams® Atelier`
      );
    },
  },
];
