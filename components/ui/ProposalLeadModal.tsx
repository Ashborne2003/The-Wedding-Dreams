'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileDown, Loader2, Lock, X } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { LeadBudgetAllocationItem } from '@/lib/twd-types';
import { generateUuid } from '@/lib/supabase-sync';

export interface ProposalLeadContext {
  proposalName: string;
  proposalType: 'Venue' | 'Vendor' | 'Budget Proposal';
  defaultLocation?: string;
  guestCount?: string;
  theme?: string;
  budgetRange?: string;
  estimatedValueLakhs?: number;
  budgetBreakdown?: LeadBudgetAllocationItem[];
}

interface ProposalLeadModalProps {
  isOpen: boolean;
  context: ProposalLeadContext | null;
  onClose: () => void;
  onGeneratePdf: () => Promise<void>;
  successToastMessage?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function ProposalLeadModal({
  isOpen,
  context,
  onClose,
  onGeneratePdf,
  successToastMessage,
}: ProposalLeadModalProps) {
  const { addLeadAsync, showToast } = useTWDData();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [cityOrDate, setCityOrDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!context || isSubmitting) return;

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();
    const trimmedCityOrDate = cityOrDate.trim();

    if (!trimmedName) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!isValidPhone(trimmedPhone) || trimmedPhone.replace(/\D/g, '').length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const noteText = `Proposal PDF Download — ${context.proposalName}${
        trimmedCityOrDate ? ` (Preferred City/Date: ${trimmedCityOrDate})` : ''
      }`;

      const result = await addLeadAsync({
        coupleName: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        eventDate: trimmedCityOrDate || 'Flexible Dates',
        location: trimmedCityOrDate || context.defaultLocation || 'Delhi NCR',
        guestCount: context.guestCount || '300–700',
        theme: context.theme || 'Royal Heritage',
        budgetRange: context.budgetRange || 'Custom Proposal',
        estimatedValueLakhs: context.estimatedValueLakhs,
        budgetBreakdown: context.budgetBreakdown,
        source: 'Proposal PDF Download',
        interestedIn: `Proposal PDF Download: ${context.proposalName}`,
        message: `Requested & downloaded Proposal PDF for ${context.proposalName} (${context.proposalType}).${
          trimmedCityOrDate
            ? ` Preferred City / Date: ${trimmedCityOrDate}.`
            : ''
        }`,
        notes: [
          {
            id: generateUuid(),
            text: noteText,
            createdAt: new Date().toISOString(),
          },
        ],
      });

      if (!result.ok) {
        setErrorMessage(
          result.error ||
            'Could not save your details right now. Please try again.'
        );
        return;
      }

      await onGeneratePdf();

      setFullName('');
      setPhone('');
      setEmail('');
      setCityOrDate('');
      onClose();
      showToast(
        successToastMessage ||
          `Proposal PDF downloaded for ${context.proposalName}.`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while generating your proposal PDF.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && context && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
          data-lenis-prevent
          className="fixed inset-0 z-[70] bg-[#1E1614]/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="proposal-lead-modal-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/55 rounded-2xl shadow-[0_24px_60px_-20px_rgba(30,22,20,0.45)] overflow-hidden my-auto"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close proposal download modal"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center bg-[#FFFDF9] border border-[#C59B27]/40 text-[#5C4F47] hover:text-[#9E1B24] hover:border-[#9E1B24] transition-colors cursor-pointer disabled:opacity-50 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-8 space-y-5">
              <div className="space-y-2 pr-8">
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Bespoke Proposal Access</span>
                </div>
                <h2
                  id="proposal-lead-modal-title"
                  className="font-serif text-2xl sm:text-3xl text-[#1E1614] leading-snug"
                >
                  Download Your{' '}
                  <span className="italic text-[#9E1B24]">Proposal PDF</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                  Enter your contact details to unlock the curated PDF dossier
                  for{' '}
                  <strong className="text-[#1E1614] font-medium">
                    {context.proposalName}
                  </strong>
                  .
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="proposal-lead-name"
                    className="block text-[11px] uppercase tracking-[0.1em] text-[#5C4F47] font-medium"
                  >
                    Full Name <span className="text-[#9E1B24]">*</span>
                  </label>
                  <input
                    id="proposal-lead-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Ananya & Kabir Malhotra"
                    disabled={isSubmitting}
                    className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="proposal-lead-phone"
                      className="block text-[11px] uppercase tracking-[0.1em] text-[#5C4F47] font-medium"
                    >
                      Phone Number <span className="text-[#9E1B24]">*</span>
                    </label>
                    <input
                      id="proposal-lead-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98100 00000"
                      disabled={isSubmitting}
                      className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="proposal-lead-email"
                      className="block text-[11px] uppercase tracking-[0.1em] text-[#5C4F47] font-medium"
                    >
                      Email Address <span className="text-[#9E1B24]">*</span>
                    </label>
                    <input
                      id="proposal-lead-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                      className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="proposal-lead-city-date"
                    className="block text-[11px] uppercase tracking-[0.1em] text-[#5C4F47] font-medium"
                  >
                    Preferred Wedding City / Date{' '}
                    <span className="normal-case tracking-normal text-[#5C4F47]/75">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="proposal-lead-city-date"
                    type="text"
                    value={cityOrDate}
                    onChange={(e) => setCityOrDate(e.target.value)}
                    placeholder="e.g., Udaipur · November 2026"
                    disabled={isSubmitting}
                    className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 bg-[#9E1B24]/10 border border-[#9E1B24]/35 text-xs text-[#9E1B24] rounded-xl"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-4 py-2.5 border border-[#C59B27]/45 bg-[#FFFDF9] text-xs font-medium text-[#5C4F47] hover:text-[#1E1614] hover:border-[#9E1B24]/50 transition-colors cursor-pointer disabled:opacity-50 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer disabled:opacity-70 rounded-xl"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving &amp; Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Unlock &amp; Download PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

