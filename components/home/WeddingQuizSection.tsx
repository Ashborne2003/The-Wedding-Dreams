'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ClipboardCheck,
  Compass,
  Crown,
  FileDown,
  Flower2,
  Loader2,
  Lock,
  MapPin,
  Music,
  RotateCcw,
  Sparkles,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { runSubmissionGuard } from '@/lib/submission-guard';
import { generateUuid } from '@/lib/supabase-sync';
import { exportQuizBlueprintPDF } from '@/lib/pdf-proposal';
import { CelebrationTheme, Vendor, Venue } from '@/lib/twd-types';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';

const VIBE_OPTIONS = [
  {
    id: 'Royal Palace',
    mappedTheme: 'Royal Heritage' as CelebrationTheme,
    label: 'Royal Palace',
    mood: 'Carved sandstone courtyards, regal baraat avenues, antique brass & candlelit pheras.',
    imageUrl: '/images/hero-destination-palace.jpg',
    personaTitle: 'The Royal Mewar Heirloom',
    personaCopy:
      'Your celebration centres on monumental heritage architecture, warm candlelight on carved stone, and timeless Rajputana hospitality.',
  },
  {
    id: 'Coastal Luxury',
    mappedTheme: 'Destination Beach/Hills' as CelebrationTheme,
    label: 'Coastal Luxury',
    mood: 'Sun-kissed shores, cascading ivory jasmine, open-air sundowners & breezy resort buyouts.',
    imageUrl: '/images/hero-engagement-floral.jpg',
    personaTitle: 'The Sunlit Coastal Sanctuary',
    personaCopy:
      'An effortless destination retreat where ocean horizons or serene lakeside vistas become the stage for unhurried, intimate rituals.',
  },
  {
    id: 'Modern Minimalist',
    mappedTheme: 'Modern Minimal' as CelebrationTheme,
    label: 'Modern Minimalist',
    mood: 'Sculptural monochrome florals, glasshouse pavilions, suspended crystal & gallery lighting.',
    imageUrl: '/images/scenography-chandeliers.jpg',
    personaTitle: 'The Sculptural Modernist Gala',
    personaCopy:
      'Architectural precision, curated acoustic staging, and editorial floral installations define a celebration that feels bold yet serene.',
  },
  {
    id: 'Grand Ballroom',
    mappedTheme: 'Sufi Night' as CelebrationTheme,
    label: 'Grand Ballroom',
    mood: 'Five-star chandelier ballrooms, live Sufi & concert stages, velvet lounges & black-tie galas.',
    imageUrl: '/images/hero-grand-reception.jpg',
    personaTitle: 'The Imperial Ballroom Soirée',
    personaCopy:
      'High-drama evening grandeur—soaring crystal chandeliers, orchestral live entertainment, and white-glove five-star hospitality.',
  },
] as const;

const GUEST_RANGE_OPTIONS = [
  {
    id: 'Under 100',
    label: 'Under 100 Guests',
    note: 'Ultra-private family & close circle buyout',
    targetCount: 80,
  },
  {
    id: '100–300',
    label: '100 – 300 Guests',
    note: 'Curated destination celebration & boutique palace',
    targetCount: 220,
  },
  {
    id: '300–700',
    label: '300 – 700 Guests',
    note: 'Grand multi-day estate or luxury hotel takeover',
    targetCount: 450,
  },
  {
    id: '700+',
    label: '700+ Guests',
    note: 'Monumental royal reception & expansive lawns',
    targetCount: 850,
  },
] as const;

const EVENT_DAYS_OPTIONS = [
  {
    id: '1–2 Events · 1–2 Days',
    label: '1–2 Events · 1–2 Days',
    note: 'Focused Pheras & Reception or intimate Engagement gala',
    eventsList: ['Wedding Ceremony', 'Reception'],
  },
  {
    id: '3 Events · 2 Days',
    label: '3 Events · 2 Days',
    note: 'Mehendi, Sangeet & Wedding Ceremony weekend',
    eventsList: ['Mehendi', 'Sangeet', 'Wedding Ceremony'],
  },
  {
    id: '4 Events · 3 Days',
    label: '4 Events · 3 Days',
    note: 'Haldi, Mehendi, Sangeet & Royal Wedding + Reception',
    eventsList: ['Haldi', 'Mehendi', 'Sangeet', 'Wedding Ceremony'],
  },
  {
    id: '5+ Events · 3–4 Days',
    label: '5+ Events · 3–4 Days',
    note: 'Full multi-day destination takeover from Welcome Dinner to Reception',
    eventsList: ['Haldi', 'Mehendi', 'Sangeet', 'Wedding Ceremony', 'Reception'],
  },
] as const;

const PRIORITY_OPTIONS = [
  {
    id: 'Decor & Architecture',
    label: 'Decor & Architecture',
    note: 'Custom 3D mandaps, floral chandeliers & spatial scenography',
    vendorCategories: ['Decorator'],
    icon: Crown,
    personaSuffix: 'with bespoke architectural scenography at the heart of every venue.',
  },
  {
    id: 'Culinary Experience',
    label: 'Culinary Experience',
    note: 'Heirloom regional feasts, live chaat theatres & molecular bars',
    vendorCategories: ['Caterer', 'Bar / Molecular Bar'],
    icon: Utensils,
    personaSuffix: 'anchored by theatrical gastronomy and artisanal cocktail bars.',
  },
  {
    id: 'Entertainment & Artists',
    label: 'Entertainment & Artists',
    note: 'Live Sufi bands, celebrity headliners, DJs & choreographed entries',
    vendorCategories: ['Entertainment'],
    icon: Music,
    personaSuffix: 'powered by unforgettable live music and concert-grade production.',
  },
  {
    id: 'Guest Hospitality',
    label: 'Guest Hospitality',
    note: 'Seamless airport concierges, luxury fleets, hampers & RSVP desks',
    vendorCategories: ['Logistics & Guest Management', 'Bridal & Groom Services'],
    icon: Sparkles,
    personaSuffix: 'defined by white-glove guest care from arrival to farewell.',
  },
] as const;

const BUDGET_RANGE_OPTIONS = [
  {
    id: '₹25L – ₹50L',
    label: '₹25L – ₹50L',
    note: 'Boutique luxury estates & intimate curated celebrations',
    estLakhs: 40,
    maxVenueLakhs: 28,
  },
  {
    id: '₹50L – ₹1 Cr',
    label: '₹50L – ₹1 Cr',
    note: 'Signature farmhouses, 5-star hotels & multi-event styling',
    estLakhs: 75,
    maxVenueLakhs: 45,
  },
  {
    id: '₹1 Cr – ₹2.5 Cr',
    label: '₹1 Cr – ₹2.5 Cr',
    note: 'Destination palace buyouts, full floral architecture & live bands',
    estLakhs: 175,
    maxVenueLakhs: 75,
  },
  {
    id: '₹2.5 Cr+',
    label: '₹2.5 Cr+',
    note: 'Ultra-luxury royal palace takeovers & bespoke international production',
    estLakhs: 320,
    maxVenueLakhs: 999,
  },
] as const;

const TOTAL_STEPS = 5;

const STEP_LABELS = [
  'Wedding Vibe',
  'Guest Count',
  'Events & Days',
  'Top Priority',
  'Budget Range',
] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function WeddingQuizSection() {
  const {
    data,
    addLeadAsync,
    showToast,
    applyShortlistAndNavigate,
  } = useTWDData();
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [direction, setDirection] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // 5 Quiz Answers
  const [vibeId, setVibeId] = useState<string>('Royal Palace');
  const [guestRangeId, setGuestRangeId] = useState<string>('300–700');
  const [eventsDaysId, setEventsDaysId] = useState<string>('4 Events · 3 Days');
  const [priorityId, setPriorityId] = useState<string>('Decor & Architecture');
  const [budgetRangeId, setBudgetRangeId] = useState<string>('₹1 Cr – ₹2.5 Cr');

  // Result Lead Capture ("Unlock Personalized Blueprint")
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [unlockedClient, setUnlockedClient] = useState<{
    name: string;
    phone: string;
    email: string;
  } | null>(null);

  const selectedVibe = useMemo(
    () => VIBE_OPTIONS.find((v) => v.id === vibeId) ?? VIBE_OPTIONS[0],
    [vibeId]
  );
  const selectedGuests = useMemo(
    () =>
      GUEST_RANGE_OPTIONS.find((g) => g.id === guestRangeId) ??
      GUEST_RANGE_OPTIONS[2],
    [guestRangeId]
  );
  const selectedEvents = useMemo(
    () =>
      EVENT_DAYS_OPTIONS.find((e) => e.id === eventsDaysId) ??
      EVENT_DAYS_OPTIONS[2],
    [eventsDaysId]
  );
  const selectedPriority = useMemo(
    () =>
      PRIORITY_OPTIONS.find((p) => p.id === priorityId) ?? PRIORITY_OPTIONS[0],
    [priorityId]
  );
  const selectedBudget = useMemo(
    () =>
      BUDGET_RANGE_OPTIONS.find((b) => b.id === budgetRangeId) ??
      BUDGET_RANGE_OPTIONS[2],
    [budgetRangeId]
  );

  // Dynamically match 2-3 real Venues from Supabase-loaded catalog (with fallback to top featured venues)
  const matchedVenues = useMemo<Venue[]>(() => {
    const scored = data.venues.map((venue) => {
      let score = venue.featured ? 6 : 0;
      if (venue.themes.includes(selectedVibe.mappedTheme)) score += 18;
      if (
        venue.maxGuests >= selectedGuests.targetCount &&
        venue.minGuests <= selectedGuests.targetCount + 150
      ) {
        score += 10;
      }
      if (venue.startingPrice <= selectedBudget.maxVenueLakhs) {
        score += 8;
      }
      score += venue.rating;
      return { venue, score };
    });

    const sorted = scored.sort((a, b) => b.score - a.score).map((s) => s.venue);
    if (sorted.length >= 3) return sorted.slice(0, 3);

    const featuredFallback = data.venues.filter((v) => v.featured);
    return (featuredFallback.length > 0 ? featuredFallback : data.venues).slice(
      0,
      3
    );
  }, [data.venues, selectedVibe, selectedGuests, selectedBudget]);

  // Dynamically match 2-3 real Vendors aligned with Top Priority
  const matchedVendors = useMemo<Vendor[]>(() => {
    const targetCats: readonly string[] = selectedPriority.vendorCategories;
    const priorityMatches = data.vendors
      .filter((v) => targetCats.includes(v.category))
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return b.rating - a.rating;
      });

    if (priorityMatches.length >= 2) {
      return priorityMatches.slice(0, 3);
    }

    const fallback = [...data.vendors].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.rating - a.rating;
    });
    return fallback.slice(0, 3);
  }, [data.vendors, selectedPriority]);

  const planningChecklist = useMemo<string[]>(() => {
    const items: string[] = [
      `9–12 Months Out: Lock ${selectedVibe.label} venue buyout & room block for ${selectedGuests.label.toLowerCase()}.`,
      `7–9 Months Out: Finalize ${selectedPriority.label} lead studio and architectural moodboard.`,
      `5–6 Months Out: Map ${selectedEvents.label} itinerary, acoustic staging, and catering tasting.`,
      `3–4 Months Out: Confirm guest RSVP concierge, travel transfers, and bespoke stationery suite.`,
      `4–6 Weeks Out: Complete technical show-calling walkthrough and 10% contingency sign-off.`,
    ];
    return items;
  }, [selectedVibe, selectedGuests, selectedPriority, selectedEvents]);

  const personaSummaryText = `${selectedVibe.personaCopy} Planned for ${selectedGuests.label.toLowerCase()} across ${selectedEvents.label.toLowerCase()}, ${selectedPriority.personaSuffix}`;

  const buildQuizPdfPayload = (client: {
    name: string;
    phone: string;
    email: string;
  }) => ({
    clientName: client.name,
    clientPhone: client.phone,
    clientEmail: client.email,
    personaTitle: selectedVibe.personaTitle,
    personaSummary: personaSummaryText,
    vibe: selectedVibe.label,
    guestRange: selectedGuests.label,
    eventsDays: selectedEvents.label,
    topPriority: selectedPriority.label,
    budgetBand: selectedBudget.label,
    matchedVenues: matchedVenues.map((v) => ({
      name: v.name,
      location: v.location,
      startingPrice: v.startingPrice,
    })),
    matchedVendors: matchedVendors.map((vnd) => ({
      name: vnd.name,
      category: vnd.category,
      location: vnd.location,
    })),
    checklist: planningChecklist,
    brand: data.brand,
  });

  const handleNext = () => {
    if (step < TOTAL_STEPS) {
      setDirection(1);
      setStep((prev) => prev + 1);
    } else {
      setDirection(1);
      setIsCompleted(true);
    }
  };

  const handleBack = () => {
    if (isCompleted) {
      setIsCompleted(false);
      setDirection(-1);
      setStep(TOTAL_STEPS);
      return;
    }
    if (step > 1) {
      setDirection(-1);
      setStep((prev) => prev - 1);
    }
  };

  const handleRetake = () => {
    setIsCompleted(false);
    setLeadSubmitted(false);
    setUnlockedClient(null);
    setLeadError(null);
    setStep(1);
    setDirection(-1);
  };

  const handlePlanThisWedding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setLeadError(null);

    const trimmedName = clientName.trim();
    const trimmedPhone = phoneTrim(clientPhone);
    const trimmedEmail = clientEmail.trim();

    if (trimmedName.length < 2) {
      setLeadError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      setLeadError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setLeadError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const guard = await runSubmissionGuard('wedding-quiz', turnstileToken);
      if (!guard.ok) {
        setLeadError(guard.error || 'Submission blocked. Please try again.');
        setIsSubmitting(false);
        return;
      }
      const quizSummaryNote = `Wedding Quiz Lead (${selectedVibe.personaTitle}) — 1. Vibe: ${selectedVibe.label} | 2. Guests: ${selectedGuests.label} | 3. Events/Days: ${selectedEvents.label} | 4. Top Priority: ${selectedPriority.label} | 5. Budget: ${selectedBudget.label}`;

      const result = await addLeadAsync({
        coupleName: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        eventDate: selectedEvents.label,
        location: matchedVenues[0]?.location || 'Delhi NCR',
        guestCount: selectedGuests.id,
        theme: selectedVibe.mappedTheme,
        budgetRange: selectedBudget.label,
        estimatedValueLakhs: selectedBudget.estLakhs,
        source: 'Wedding Quiz',
        interestedIn: `Wedding Quiz Lead: ${selectedVibe.personaTitle}`,
        quizResponses: {
          eventTypes: [...selectedEvents.eventsList],
          theme: selectedVibe.label,
          venueCategory: matchedVenues[0]?.category || 'Curated Portfolio',
          location: matchedVenues[0]?.location || 'Pan-India',
          guestCount: selectedGuests.id,
          budgetTier: selectedBudget.label,
          servicesNeeded: [...selectedPriority.vendorCategories],
          personaTitle: selectedVibe.personaTitle,
        },
        message: quizSummaryNote,
        notes: [
          {
            id: generateUuid(),
            text: quizSummaryNote,
            createdAt: new Date().toISOString(),
          },
        ],
      });

      if (!result.ok) {
        setLeadError(
          result.error ||
          'Unable to save your wedding blueprint right now. Please try again.'
        );
        return;
      }

      const clientInfo = {
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
      };
      setUnlockedClient(clientInfo);
      setLeadSubmitted(true);

      await exportQuizBlueprintPDF(buildQuizPdfPayload(clientInfo));

      showToast(
        `Your ${selectedVibe.personaTitle} blueprint is unlocked & PDF downloaded.`
      );
      setClientName('');
      setClientPhone('');
      setClientEmail('');
    } catch (err) {
      setLeadError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPercent = isCompleted
    ? 100
    : Math.round((step / TOTAL_STEPS) * 100);

  return (
    <section
      id="celebration-quiz"
      aria-labelledby="wedding-quiz-heading"
      className="relative scroll-mt-24 bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32"
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        {/* Section Header */}
        <div
          data-gsap="reveal"
          className="text-center max-w-3xl mx-auto space-y-3.5"
        >
          <div className="inline-flex items-center justify-center gap-2 text-xs tracking-[0.18em] text-[#9A7412] font-semibold uppercase">
            <Flower2 className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
            <span>5-Step Luxury Discovery</span>
          </div>
          <h2
            id="wedding-quiz-heading"
            className="font-serif text-[clamp(2.35rem,4vw,3.65rem)] leading-[1.08] font-normal text-[#1E1614] text-balance"
          >
            Discover Your{' '}
            <span className="italic text-[#9E1B24]">Celebration Blueprint</span>
          </h2>
          <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed max-w-2xl mx-auto">
            Answer five curated questions to uncover your Wedding Style Persona
            and explore real matched venues and artisans from our portfolio.
          </p>
        </div>

        {/* Framed Royal Ivory & Gold Interactive Quiz Card */}
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_24px_55px_-34px_rgba(30,22,20,0.22)] rounded-2xl overflow-hidden">
          {/* Top Progress Strip */}
          <div className="px-6 sm:px-10 pt-6 pb-5 border-b border-[#C59B27]/25 bg-[#F3EBE0]/65 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#9E1B24] font-medium">
                <Compass className="w-4 h-4 text-[#C59B27]" strokeWidth={1.6} />
                <span>
                  {isCompleted
                    ? 'Blueprint Complete · Personalized Recommendations'
                    : `Step ${step} of ${TOTAL_STEPS} · ${STEP_LABELS[step - 1]}`}
                </span>
              </div>
              <span className="text-[#5C4F47] tabular-nums font-medium">
                {progressPercent}% Complete
              </span>
            </div>

            {/* Smooth Antique Gold Progress Bar */}
            <div className="h-1 w-full bg-[#C59B27]/20 rounded-full overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#9E1B24] rounded-full"
              />
            </div>

            {/* 5-Step Breadcrumb Indicator */}
            {!isCompleted && (
              <div className="hidden md:grid grid-cols-5 gap-2 pt-1">
                {STEP_LABELS.map((label, idx) => {
                  const num = idx + 1;
                  const done = num < step;
                  const active = num === step;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={num > step}
                      onClick={() => {
                        if (num < step) {
                          setDirection(-1);
                          setStep(num);
                        }
                      }}
                      className={`text-left text-[11px] truncate transition-colors rounded-xl ${active
                        ? 'text-[#9E1B24] font-semibold'
                        : done
                          ? 'text-[#1E1614] hover:text-[#9E1B24] cursor-pointer'
                          : 'text-[#5C4F47]/55 cursor-default'
                        }`}
                    >
                      <span className="tabular-nums mr-1">0{num}.</span>
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step Body */}
          <div className="p-6 sm:p-10 min-h-[420px] flex flex-col justify-between gap-8">
            <AnimatePresence mode="wait" custom={direction}>
              {isCompleted ? (
                <motion.div
                  key="quiz-result"
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-8"
                >
                  {/* Matched Persona Banner */}
                  <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl">
                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-xs tracking-[0.16em] uppercase text-[#9E1B24] font-semibold inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Your Wedding Style Persona</span>
                      </p>
                      <h3 className="font-serif text-3xl sm:text-4xl text-[#1E1614] leading-tight">
                        {selectedVibe.personaTitle}
                      </h3>
                      <p className="text-sm text-[#5C4F47] leading-relaxed">
                        {selectedVibe.personaCopy} Planned for{' '}
                        {selectedGuests.label.toLowerCase()} across{' '}
                        {selectedEvents.label.toLowerCase()},{' '}
                        {selectedPriority.personaSuffix}
                      </p>
                      <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-3 py-1 bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl text-[#1E1614]">
                          {selectedVibe.label}
                        </span>
                        <span className="px-3 py-1 bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl text-[#1E1614]">
                          {selectedGuests.label}
                        </span>
                        <span className="px-3 py-1 bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl text-[#1E1614]">
                          {selectedEvents.label}
                        </span>
                        <span className="px-3 py-1 bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl text-[#1E1614]">
                          Priority: {selectedPriority.label}
                        </span>
                        <span className="px-3 py-1 bg-[#FFFDF9] border border-[#C59B27]/40 rounded-xl text-[#9E1B24] font-medium">
                          {selectedBudget.label}
                        </span>
                      </div>
                    </div>
                    <div className="lg:col-span-4 flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          applyShortlistAndNavigate(
                            {
                              theme: selectedVibe.mappedTheme,
                              guestCount: selectedGuests.id,
                            },
                            'venues'
                          )
                        }
                        className="w-full min-h-[46px] px-5 py-2.5 border border-[#C59B27]/60 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer rounded-xl"
                      >
                        <span>Explore All Matching Venues</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#9E1B24]" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="w-full min-h-[42px] px-4 py-2 border border-[#C59B27]/40 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs text-[#5C4F47] hover:text-[#1E1614] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer rounded-xl"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#9E1B24]" />
                        <span>Retake Discovery Quiz</span>
                      </button>
                    </div>
                  </div>

                  {/* Gated Reveal: Matched Venues, Vendors & Planning Checklist */}
                  <div className="relative space-y-8">
                    <div
                      className={`space-y-8 transition-all duration-500 ${leadSubmitted
                        ? ''
                        : 'blur-[5px] select-none pointer-events-none'
                        }`}
                    >
                      {/* Matched Venues */}
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="font-serif text-2xl text-[#1E1614]">
                            Recommended Venues from Our Portfolio
                          </h4>
                          <span className="text-xs text-[#5C4F47]">
                            Curated for {selectedVibe.label} ·{' '}
                            {selectedGuests.label}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                          {matchedVenues.map((venue) => (
                            <article
                              key={venue.id}
                              className="group bg-[#FBF7F0] border border-[#C59B27]/35 hover:border-[#9E1B24]/60 transition-colors flex flex-col justify-between rounded-2xl overflow-hidden"
                            >
                              <div>
                                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EBE0]">
                                  <LuxuryImage
                                    src={venue.imageUrl}
                                    alt={venue.name}
                                    sizes="(max-width: 768px) 100vw, 33vw"
                                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1614]/55 via-transparent to-transparent" />
                                  <span className="absolute bottom-3 left-3.5 text-[11px] text-[#F3DF99] truncate right-3.5">
                                    {venue.category}
                                  </span>
                                </div>
                                <div className="p-4 space-y-1.5">
                                  <div className="flex items-center justify-between text-xs text-[#5C4F47]">
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <MapPin className="w-3 h-3 text-[#9E1B24] shrink-0" />
                                      <span className="truncate">
                                        {venue.location}
                                      </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 tabular-nums text-[#1E1614] font-medium shrink-0">
                                      <Star className="w-3 h-3 text-[#C59B27] fill-[#C59B27]" />
                                      {venue.rating.toFixed(1)}
                                    </span>
                                  </div>
                                  <h5 className="font-serif text-xl text-[#1E1614] leading-snug line-clamp-1">
                                    {venue.name}
                                  </h5>
                                  <p className="text-[11px] text-[#5C4F47] flex items-center gap-1.5 tabular-nums">
                                    <Users className="w-3 h-3 text-[#C59B27]" />
                                    {venue.guestCapacity}
                                  </p>
                                </div>
                              </div>
                              <div className="px-4 py-3 border-t border-[#C59B27]/25 flex items-center justify-between text-xs">
                                <span className="font-serif text-lg text-[#1E1614] tabular-nums">
                                  ₹{venue.startingPrice}L{' '}
                                  <span className="font-sans text-[10px] text-[#5C4F47]">
                                    onwards
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    applyShortlistAndNavigate(
                                      { searchQuery: venue.name },
                                      'venues'
                                    )
                                  }
                                  className="text-[#9E1B24] hover:text-[#1E1614] font-medium cursor-pointer rounded-xl"
                                >
                                  Inspect →
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>

                      {/* Matched Vendors for Priority */}
                      {matchedVendors.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="font-serif text-2xl text-[#1E1614]">
                              Matched {selectedPriority.label} Specialists
                            </h4>
                            <span className="text-xs text-[#5C4F47]">
                              Handpicked from our 14-category guild
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {matchedVendors.map((vendor) => (
                              <article
                                key={vendor.id}
                                className="bg-[#FBF7F0] border border-[#C59B27]/35 hover:border-[#9E1B24]/60 transition-colors p-4 flex flex-col justify-between gap-3 rounded-2xl"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px] text-[#9E1B24] font-medium">
                                    <span className="truncate pr-2">
                                      {vendor.category}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[#1E1614] shrink-0">
                                      <Star className="w-3 h-3 text-[#C59B27] fill-[#C59B27]" />
                                      {vendor.rating.toFixed(1)}
                                    </span>
                                  </div>
                                  <h5 className="font-serif text-lg text-[#1E1614] leading-snug line-clamp-1">
                                    {vendor.name}
                                  </h5>
                                  <p className="text-xs text-[#5C4F47] line-clamp-2">
                                    {vendor.description}
                                  </p>
                                </div>
                                <div className="pt-2 border-t border-[#C59B27]/20 flex items-center justify-between text-xs">
                                  <span className="text-[#5C4F47] truncate pr-2">
                                    {vendor.location}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyShortlistAndNavigate(
                                        { searchQuery: vendor.name },
                                        'vendors'
                                      )
                                    }
                                    className="text-[#9E1B24] hover:text-[#1E1614] font-medium cursor-pointer shrink-0"
                                  >
                                    View →
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recommended Timeline & Planning Checklist */}
                      <div className="bg-[#FBF7F0] border border-[#C59B27]/35 p-5 sm:p-6 space-y-3 rounded-2xl">
                        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                          <ClipboardCheck className="w-4 h-4 text-[#C59B27]" />
                          <span>Recommended Timeline &amp; Planning Checklist</span>
                        </div>
                        <ul className="space-y-2 text-xs sm:text-sm text-[#1E1614]">
                          {planningChecklist.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 leading-relaxed"
                            >
                              <Check className="w-3.5 h-3.5 text-[#C59B27] shrink-0 mt-1" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {!leadSubmitted && (
                      <div className="absolute inset-0 flex items-center justify-center p-4">
                        <div className="bg-[#FFFDF9]/95 border border-[#C59B27]/65 px-6 py-5 rounded-2xl shadow-md text-center max-w-md space-y-1.5">
                          <Lock className="w-5 h-5 text-[#9E1B24] mx-auto" />
                          <p className="font-serif text-xl text-[#1E1614]">
                            Unlock Your Full Wedding Blueprint
                          </p>
                          <p className="text-xs text-[#5C4F47] leading-relaxed">
                            Submit your name, phone, and email below to reveal
                            your matched venues, priority specialists, planning
                            checklist, and auto-download your branded PDF.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* "Unlock Blueprint & Download PDF" Lead Capture */}
                  <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-6 sm:p-8 space-y-4 rounded-2xl">
                    <div className="space-y-1">
                      <h4 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                        {leadSubmitted
                          ? 'Your Personalized Wedding Blueprint is Ready'
                          : 'Unlock Full Blueprint & Download PDF'}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#5C4F47]">
                        {leadSubmitted
                          ? 'Your branded Wedding Blueprint PDF has been downloaded and logged to our concierge desk.'
                          : 'Enter your contact details to reveal all matched venues, specialists, checklist, and download your Wedding Blueprint PDF.'}
                      </p>
                    </div>

                    {leadSubmitted && unlockedClient ? (
                      <div className="bg-[#FFFDF9] border border-[#C59B27]/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl">
                        <div className="flex items-start gap-3">
                          <Check className="w-5 h-5 text-[#9E1B24] shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-[#1E1614]">
                              Unlocked for {unlockedClient.name}
                            </p>
                            <p className="text-xs text-[#5C4F47] leading-relaxed">
                              Our senior concierge has received your{' '}
                              <strong>{selectedVibe.personaTitle}</strong>{' '}
                              blueprint.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void exportQuizBlueprintPDF(
                              buildQuizPdfPayload(unlockedClient)
                            )
                          }
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer shrink-0 rounded-xl"
                        >
                          <FileDown className="w-3.5 h-3.5 text-[#F3DF99]" />
                          <span>Download Blueprint PDF Again</span>
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handlePlanThisWedding}
                        noValidate
                        className="space-y-3"
                      >
                        <TurnstileWidget onToken={setTurnstileToken} />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            required
                            value={clientName}
                            onChange={(e) => setClientName(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Full Name *"
                            aria-label="Full Name"
                            className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                          />
                          <input
                            type="tel"
                            required
                            value={clientPhone}
                            onChange={(e) => setClientPhone(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Phone / WhatsApp *"
                            aria-label="Phone Number"
                            className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] tabular-nums rounded-xl disabled:opacity-60"
                          />
                          <input
                            type="email"
                            required
                            value={clientEmail}
                            onChange={(e) => setClientEmail(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Email Address *"
                            aria-label="Email Address"
                            className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                          />
                        </div>
                        <MagneticButton
                          type="submit"
                          disabled={isSubmitting}
                          wrapperClassName="w-full flex"
                          className="w-full h-12 px-5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 rounded-xl"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-[#F3DF99]" />
                              <span>Unlocking &amp; Generating Blueprint PDF...</span>
                            </>
                          ) : (
                            <>
                              <FileDown className="w-4 h-4 text-[#F3DF99]" />
                              <span>
                                Unlock Full Blueprint &amp; Download PDF
                              </span>
                            </>
                          )}
                        </MagneticButton>
                        {leadError && (
                          <p
                            role="alert"
                            className="text-xs text-[#9E1B24] font-medium"
                          >
                            {leadError}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`quiz-step-${step}`}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, x: direction * 20 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * -20 }
                  }
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  {/* STEP 1: WEDDING VIBE */}
                  {step === 1 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Choose your signature wedding vibe
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Select the architectural mood and atmosphere that
                          speaks to your celebration.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {VIBE_OPTIONS.map((opt) => {
                          const active = vibeId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setVibeId(opt.id)}
                              aria-pressed={active}
                              className={`group text-left border transition-all duration-200 cursor-pointer flex flex-col overflow-hidden rounded-2xl ${active
                                ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                                }`}
                            >
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9DFD1]">
                                <LuxuryImage
                                  src={opt.imageUrl}
                                  alt={opt.label}
                                  sizes="(max-width: 640px) 100vw, 25vw"
                                  className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                                />
                                {active && (
                                  <span className="absolute top-2.5 right-2.5 w-6 h-6 bg-[#9E1B24] text-[#FFFDF9] flex items-center justify-center rounded-lg">
                                    <Check
                                      className="w-3.5 h-3.5"
                                      strokeWidth={2.2}
                                    />
                                  </span>
                                )}
                              </div>
                              <div className="p-4 space-y-1.5 flex-1">
                                <p className="font-serif text-xl font-medium text-[#1E1614] leading-snug">
                                  {opt.label}
                                </p>
                                <p className="text-xs text-[#5C4F47] leading-relaxed">
                                  {opt.mood}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 2: GUEST COUNT RANGE */}
                  {step === 2 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          How many guests will celebrate with you?
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          We match properties with ideal lawn proportions,
                          ballroom acoustics, and room inventory.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {GUEST_RANGE_OPTIONS.map((opt) => {
                          const active = guestRangeId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setGuestRangeId(opt.id)}
                              aria-pressed={active}
                              className={`p-5 text-left border transition-all duration-200 cursor-pointer flex items-start justify-between gap-3 rounded-2xl ${active
                                ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                                }`}
                            >
                              <div className="space-y-1">
                                <p className="font-serif text-2xl text-[#1E1614]">
                                  {opt.label}
                                </p>
                                <p className="text-xs text-[#5C4F47]">
                                  {opt.note}
                                </p>
                              </div>
                              <Users
                                className={`w-5 h-5 shrink-0 mt-1 ${active ? 'text-[#9E1B24]' : 'text-[#C59B27]'
                                  }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 3: NUMBER OF EVENTS / CELEBRATION DAYS */}
                  {step === 3 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          How many events &amp; celebration days?
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Helps us calibrate venue buyout nights, multi-set
                          changeovers, and production crews.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {EVENT_DAYS_OPTIONS.map((opt) => {
                          const active = eventsDaysId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setEventsDaysId(opt.id)}
                              aria-pressed={active}
                              className={`p-5 text-left border transition-all duration-200 cursor-pointer flex items-start justify-between gap-3 rounded-2xl ${active
                                ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                                }`}
                            >
                              <div className="space-y-1">
                                <p className="font-serif text-2xl text-[#1E1614]">
                                  {opt.label}
                                </p>
                                <p className="text-xs text-[#5C4F47]">
                                  {opt.note}
                                </p>
                              </div>
                              <Calendar
                                className={`w-5 h-5 shrink-0 mt-1 ${active ? 'text-[#9E1B24]' : 'text-[#C59B27]'
                                  }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 4: TOP PRIORITY */}
                  {step === 4 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          What is your #1 celebration priority?
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          We will pair your matched venues with our top-rated
                          specialists in this discipline.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {PRIORITY_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const active = priorityId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setPriorityId(opt.id)}
                              aria-pressed={active}
                              className={`p-5 text-left border transition-all duration-200 cursor-pointer flex items-start justify-between gap-3 rounded-2xl ${active
                                ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                                }`}
                            >
                              <div className="space-y-1">
                                <p className="font-serif text-2xl text-[#1E1614]">
                                  {opt.label}
                                </p>
                                <p className="text-xs text-[#5C4F47]">
                                  {opt.note}
                                </p>
                              </div>
                              <Icon
                                className={`w-5 h-5 shrink-0 mt-1 ${active ? 'text-[#9E1B24]' : 'text-[#C59B27]'
                                  }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 5: ESTIMATED BUDGET RANGE */}
                  {step === 5 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          What is your estimated wedding budget?
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          In ₹ Lakhs / Crores, guiding our venue tier and
                          turnkey production recommendations.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {BUDGET_RANGE_OPTIONS.map((opt) => {
                          const active = budgetRangeId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setBudgetRangeId(opt.id)}
                              aria-pressed={active}
                              className={`p-5 text-left border transition-all duration-200 cursor-pointer flex items-start justify-between gap-3 rounded-2xl ${active
                                ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                                }`}
                            >
                              <div className="space-y-1">
                                <p className="font-serif text-2xl text-[#9E1B24] tabular-nums">
                                  {opt.label}
                                </p>
                                <p className="text-xs text-[#5C4F47]">
                                  {opt.note}
                                </p>
                              </div>
                              {active && (
                                <span className="w-6 h-6 bg-[#9E1B24] text-[#FFFDF9] flex items-center justify-center rounded-lg shrink-0">
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Navigation (Back / Next) */}
            {!isCompleted && (
              <div className="pt-6 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={step === 1}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed rounded-xl"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#9E1B24]" />
                  <span>Back</span>
                </button>

                <MagneticButton
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs sm:text-sm font-medium transition-colors cursor-pointer rounded-xl"
                >
                  <span>
                    {step === TOTAL_STEPS
                      ? 'Reveal My Wedding Persona'
                      : 'Next Step'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
                </MagneticButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function phoneTrim(raw: string): string {
  return raw.trim();
}
