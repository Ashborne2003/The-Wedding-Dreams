'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Heart,
  Loader2,
  Scale,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { useShortlist } from '@/components/ShortlistProvider';
import { VenueCompareModal } from '@/components/VenueCompareModal';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

export function ShortlistDrawer() {
  const { data, activeView, addLeadAsync, showToast } = useTWDData();
  const {
    items,
    totalCount,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    removeItem,
    clearAll,
    getShareUrl,
    getShortlistWhatsAppUrl,
    openCompare,
  } = useShortlist();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (activeView === 'admin') {
    return null;
  }

  const shortlistedVenueIds = items
    .filter((i) => i.type === 'venue')
    .map((i) => i.id);

  const formattedShortlistSummary = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.type === 'venue' ? 'Venue' : 'Vendor'} · ${item.location})`
    )
    .join('\n');

  const whatsappShareUrl = getShortlistWhatsAppUrl();

  const handleShareShortlist = async () => {
    const shareUrl = getShareUrl();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Our Wedding Shortlist · The Wedding Dreams®',
          text: 'Explore the wedding venues & artisans we shortlisted:',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !phone.trim()) {
      setFormError('Please enter your name and phone number.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      setFormError('Please enter a valid 10-digit mobile number');
      return;
    }

    setSubmitting(true);
    try {
      const res = await addLeadAsync({
        coupleName: name.trim(),
        phone: phone.trim(),
        email: '',
        eventDate: eventDate.trim() || 'Flexible Dates',
        location: items[0]?.location || 'Delhi NCR',
        guestCount: '300–700',
        theme: 'Royal Heritage',
        budgetRange: 'Custom Shortlist',
        source: items[0]?.type === 'vendor' ? 'Vendor' : 'Venue',
        interestedIn: `Shortlisted Items (${items.length})`,
        message: `Requested consultation for shortlisted venues & vendors:\n${formattedShortlistSummary}`,
      });

      if (!res.ok) {
        setFormError(
          res.error || 'Unable to submit right now. Please try WhatsApp.'
        );
        return;
      }

      setSubmitted(true);
      setName('');
      setPhone('');
      setEventDate('');
      showToast('Shortlist consultation request logged with our concierge.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Compact Floating Shortlist Pill above Floating WhatsApp */}
      <button
        type="button"
        onClick={() => {
          setSubmitted(false);
          openDrawer();
        }}
        aria-label={`Open saved shortlist (${totalCount} items)`}
        className="fixed bottom-[5.25rem] right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#1E1614] border border-[#C59B27]/65 shadow-[0_12px_28px_-10px_rgba(30,22,20,0.35)] text-xs font-medium tracking-wide transition-colors cursor-pointer"
      >
        <Heart
          className={`w-4 h-4 ${
            totalCount > 0 ? 'text-[#7A1620] fill-[#7A1620]' : 'text-[#C59B27]'
          }`}
        />
        <span className="hidden sm:inline">Shortlist</span>
        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#7A1620] text-[#FBF7F0] text-[11px] tabular-nums">
          {totalCount}
        </span>
      </button>

      {/* Slide-Over Shortlist Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-[#1E1614]/65 backdrop-blur-xs flex justify-end"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Saved Wedding Shortlist"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="w-full max-w-md h-full bg-[#FBF7F0] text-[#1E1614] border-l border-[#C59B27]/45 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="px-6 py-5 bg-[#F3EBE0] border-b border-[#C59B27]/35 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A1620] font-medium">
                    Curated Wishlist
                  </p>
                  <h2 className="font-serif text-2xl text-[#1E1614] mt-0.5">
                    Saved Shortlist ({totalCount})
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {totalCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-[11px] text-[#5C4F47] hover:text-[#7A1620] underline underline-offset-4 cursor-pointer"
                    >
                      Clear all
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close shortlist drawer"
                    className="w-9 h-9 rounded-xl border border-[#C59B27]/40 bg-[#FFFDF9] flex items-center justify-center text-[#1E1614] hover:text-[#7A1620] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Saved Items List */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3"
              >
                {items.length === 0 ? (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-6 py-10 border border-dashed border-[#C59B27]/40 rounded-2xl bg-[#FFFDF9]">
                    <Heart className="w-8 h-8 text-[#C59B27] mb-3" />
                    <p className="font-serif text-xl text-[#1E1614]">
                      Your Shortlist is Empty
                    </p>
                    <p className="text-xs text-[#5C4F47] mt-1.5 leading-relaxed">
                      Tap the heart icon on any Venue or Artisan card to curate
                      your personal wedding shortlist.
                    </p>
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      className="flex items-center gap-3.5 p-3 rounded-2xl border border-[#C59B27]/35 bg-[#FFFDF9]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        width={64}
                        height={64}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#C59B27]/25"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="inline-block text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-medium">
                          {item.type === 'venue' ? 'Venue' : 'Artisan'} ·{' '}
                          {item.location}
                        </span>
                        <p className="font-serif text-base text-[#1E1614] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#5C4F47] truncate">
                          {item.category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.type, item.id)}
                        aria-label={`Remove ${item.name} from shortlist`}
                        className="w-8 h-8 rounded-xl border border-[#C59B27]/30 flex items-center justify-center text-[#5C4F47] hover:text-[#7A1620] hover:bg-[#F3EBE0] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Consultation Form + WhatsApp Share */}
              {items.length > 0 ? (
                <div className="p-5 bg-[#F3EBE0] border-t border-[#C59B27]/35 space-y-3.5">
                  {submitted ? (
                    <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 text-center space-y-2">
                      <CheckCircle2 className="w-6 h-6 text-[#7A1620] mx-auto" />
                      <p className="font-serif text-lg text-[#1E1614]">
                        Consultation Request Received
                      </p>
                      <p className="text-xs text-[#5C4F47]">
                        Our atelier team will reach out with availability for
                        your {items.length} shortlisted{' '}
                        {items.length === 1 ? 'selection' : 'selections'}.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-2.5">
                      <p className="text-xs font-medium text-[#1E1614]">
                        Request Consultation for Shortlist
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your Name *"
                          className="h-9 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Phone / WhatsApp *"
                          className="h-9 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <input
                        type="text"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        placeholder="Event Date or Month (e.g., Nov 2026)"
                        className="w-full h-9 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                      {formError ? (
                        <p className="text-[11px] text-[#7A1620]">
                          {formError}
                        </p>
                      ) : null}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-10 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium tracking-wide inline-flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer transition-colors"
                      >
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5 text-[#F3DF99]" />
                        )}
                        <span>Request Consultation for Shortlist</span>
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleShareShortlist}
                      className="h-10 rounded-xl border border-[#C59B27]/60 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span>Share Shortlist</span>
                    </button>

                    {shortlistedVenueIds.length >= 2 ? (
                      <button
                        type="button"
                        onClick={() => {
                          closeDrawer();
                          openCompare(shortlistedVenueIds.slice(0, 3));
                        }}
                        className="h-10 rounded-xl border border-[#C59B27]/60 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] hover:text-[#7A1620] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Scale className="w-3.5 h-3.5 text-[#7A1620]" />
                        <span>
                          Compare Venues ({Math.min(3, shortlistedVenueIds.length)})
                        </span>
                      </button>
                    ) : null}
                  </div>

                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full h-10 rounded-xl bg-gradient-to-r from-[#7A1620] to-[#9E1B24] hover:from-[#5F1018] hover:to-[#7A1620] text-[#FBF7F0] border border-[#C59B27]/65 text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                      shortlistedVenueIds.length >= 2 ? '' : 'sm:col-span-2'
                    }`}
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#F3DF99]" />
                    <span>Send Shortlist on WhatsApp</span>
                  </a>
                </div>
              ) : null}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <VenueCompareModal />
    </>
  );
}
