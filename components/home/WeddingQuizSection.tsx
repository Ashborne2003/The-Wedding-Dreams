'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Flower2,
  MapPin,
  RotateCcw,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
import {
  LOCATIONS,
  VENDOR_CATEGORIES,
  VENUE_CATEGORIES,
  Venue,
} from '@/lib/twd-types';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';

const EVENT_TYPE_OPTIONS = [
  {
    id: 'Full Indian Wedding',
    label: 'Full Indian Wedding',
    note: 'Multi-day ceremonies from Haldi to Pheras & Reception',
  },
  {
    id: 'Destination Wedding',
    label: 'Destination Wedding',
    note: 'Palace buyouts & hospitality across Rajasthan or Hills',
  },
  {
    id: 'Engagement / Roka',
    label: 'Engagement / Roka',
    note: 'Intimate architectural soirée & floral ring ceremony',
  },
  {
    id: 'Reception Gala',
    label: 'Reception Gala',
    note: 'Black-tie grand ballroom or sunlit estate dinner',
  },
  {
    id: 'Sangeet & Cocktail',
    label: 'Sangeet & Cocktail',
    note: 'Live artist concert production, molecular bar & stagecraft',
  },
  {
    id: 'Anniversary / Private Milestone',
    label: 'Anniversary / Private Milestone',
    note: 'Curated family heirloom dinner & bespoke styling',
  },
] as const;

const THEME_OPTIONS = [
  {
    id: 'Royal Palace Heritage',
    mappedTheme: 'Royal Heritage',
    label: 'Royal Palace Heritage',
    mood: 'Carved sandstone colonnades, sindoor velvet, antique brass urlis & regal shehnai',
    imageUrl: '/images/hero-destination-palace.jpg',
    personaTitle: 'The Royal Mewar Heirloom',
    personaCopy:
      'Your blueprint centres on monumental heritage architecture, warm candlelight on carved stone, and royal Rajputana hospitality crafted for multi-generational awe.',
  },
  {
    id: 'Sunlit Pastel Floral',
    mappedTheme: 'Pastel Floral',
    label: 'Sunlit Pastel Floral',
    mood: 'Cascading ivory jasmine, blush garden roses, sheer canopies & sunlit courtyard pheras',
    imageUrl: '/images/hero-engagement-floral.jpg',
    personaTitle: 'The Sunlit Botanical Conservatory',
    personaCopy:
      'Your celebration blooms in warm daylight—pairing sculptural pastel florals, fragrant Madurai mogra, and airy glasshouse lounges with unhurried garden charm.',
  },
  {
    id: 'Modern Architectural Minimal',
    mappedTheme: 'Modern Minimal',
    label: 'Modern Architectural Minimal',
    mood: 'Sculptural monochrome geometry, suspended crystal chandeliers & gallery-grade lighting',
    imageUrl: '/images/scenography-chandeliers.jpg',
    personaTitle: 'The Sculptural Modernist Gala',
    personaCopy:
      'Precision lines, curated acoustic staging, and gallery-like floral installations define your celebration—bold in architectural presence yet effortless in guest flow.',
  },
  {
    id: 'Sufi & Candlelit Night',
    mappedTheme: 'Sufi Night',
    label: 'Sufi & Candlelit Night',
    mood: 'Thousands of pillar candles, acoustic Sufi ensembles, oud fragrance & deep twilight gold',
    imageUrl: '/images/hero-grand-reception.jpg',
    personaTitle: 'The Twilight Sufi Soirée',
    personaCopy:
      'Built around atmospheric evening drama—glowing brass mashals, soulful live qawwali and Sufi ensembles, and artisanal culinary theatres beneath starlit skies.',
  },
  {
    id: 'Mountain / Lakeside Serenity',
    mappedTheme: 'Destination Beach/Hills',
    label: 'Mountain / Lakeside Serenity',
    mood: 'Himalayan cedar terraces, serene lake backdrops, intimate villas & unhurried mountain retreats',
    imageUrl: '/images/why-intimate-devotion.jpg',
    personaTitle: 'The Alpine & Lakeside Sanctuary',
    personaCopy:
      'An ultra-private retreat where natural vistas become the stage—combining boutique villa buyouts, crisp morning rituals, and warm hearthside celebration dinners.',
  },
] as const;

const QUIZ_GUEST_OPTIONS = [
  { label: 'Under 100', filterValue: 'Under 100', targetCount: 80 },
  { label: '100–300', filterValue: '100–300', targetCount: 220 },
  { label: '300–600', filterValue: '300–700', targetCount: 450 },
  { label: '600–1000+', filterValue: '700+', targetCount: 850 },
] as const;

const QUIZ_BUDGET_TIERS = [
  { label: '₹25L–₹50L', estLakhs: 40 },
  { label: '₹50L–₹1Cr', estLakhs: 78 },
  { label: '₹1Cr–₹2.5Cr', estLakhs: 175 },
  { label: '₹2.5Cr+', estLakhs: 320 },
] as const;

const POPULAR_DESTINATIONS = [
  'Udaipur Rajasthan',
  'Jaipur Rajasthan',
  'Chattarpur Delhi',
  'South Delhi',
  'Aerocity Delhi',
  'Mussoorie Uttarakhand',
  'Jim Corbett Uttarakhand',
  'Jodhpur Rajasthan',
] as const;

const TOTAL_STEPS = 6;

const STEP_LABELS = [
  'Event Type',
  'Aesthetic Theme',
  'Venue & Destination',
  'Scale & Budget',
  'Services Checklist',
  'Unlock Blueprint',
] as const;

export function WeddingQuizSection() {
  const {
    data,
    addLead,
    showToast,
    applyShortlistAndNavigate,
  } = useTWDData();
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [direction, setDirection] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Step 1: Event Type (multi-select)
  const [eventTypes, setEventTypes] = useState<string[]>([
    'Full Indian Wedding',
  ]);
  // Step 2: Aesthetic Theme
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    'Royal Palace Heritage'
  );
  // Step 3: Venue Preference & Location
  const [venueCategory, setVenueCategory] = useState<string>(
    'LuxuryDestination Wedding venues'
  );
  const [location, setLocation] = useState<string>('Udaipur Rajasthan');
  // Step 4: Scale & Budget
  const [guestCount, setGuestCount] = useState<string>('300–600');
  const [budgetTier, setBudgetTier] = useState<string>('₹1Cr–₹2.5Cr');
  // Step 5: Services Needed (14 Vendor Categories)
  const [servicesNeeded, setServicesNeeded] = useState<string[]>([
    'Decorator',
    'Caterer',
    'Entertainment',
    'Photography & Media',
    'Logistics & Guest Management',
  ]);
  // Step 6: Lead Capture
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [eventMonthYear, setEventMonthYear] = useState('');
  const [stepError, setStepError] = useState<string | null>(null);

  const selectedThemeObj = useMemo(
    () =>
      THEME_OPTIONS.find((t) => t.id === selectedThemeId) ?? THEME_OPTIONS[0],
    [selectedThemeId]
  );

  // Compute Top 3 Matching Venues from live directory
  const matchedVenues = useMemo<Venue[]>(() => {
    const guestOpt =
      QUIZ_GUEST_OPTIONS.find((g) => g.label === guestCount) ??
      QUIZ_GUEST_OPTIONS[2];

    const scored = data.venues.map((venue) => {
      let score = venue.featured ? 4 : 0;
      if (location && venue.location === location) score += 20;
      if (venueCategory && venue.category === venueCategory) score += 16;
      if (
        venue.themes.includes(
          selectedThemeObj.mappedTheme as Venue['themes'][number]
        )
      ) {
        score += 10;
      }
      if (
        venue.maxGuests >= guestOpt.targetCount &&
        venue.minGuests <= guestOpt.targetCount + 150
      ) {
        score += 6;
      }
      score += venue.rating;
      return { venue, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.venue);
  }, [data.venues, location, venueCategory, selectedThemeObj, guestCount]);

  const toggleEventType = (id: string) => {
    setStepError(null);
    setEventTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleService = (cat: string) => {
    setStepError(null);
    setServicesNeeded((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 1 && eventTypes.length === 0) {
      setStepError('Please select at least one celebration type to continue.');
      return;
    }
    if (step === 5 && servicesNeeded.length === 0) {
      setStepError(
        'Please select at least one specialist service you would like our atelier to orchestrate.'
      );
      return;
    }
    if (step < TOTAL_STEPS) {
      setDirection(1);
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setStepError(null);
    if (step > 1) {
      setDirection(-1);
      setStep((prev) => prev - 1);
    }
  };

  const handleSubmitBlueprint = (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    if (clientName.trim().length < 2) {
      setStepError('Please enter your couple or family name.');
      return;
    }
    if (clientPhone.replace(/\D/g, '').length < 10) {
      setStepError('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setStepError('Please enter a valid email address to receive your dossier.');
      return;
    }
    if (!eventMonthYear.trim()) {
      setStepError('Please share your tentative celebration month and year.');
      return;
    }

    const budgetObj =
      QUIZ_BUDGET_TIERS.find((b) => b.label === budgetTier) ??
      QUIZ_BUDGET_TIERS[2];

    addLead({
      coupleName: clientName.trim(),
      phone: clientPhone.trim(),
      email: clientEmail.trim(),
      eventDate: eventMonthYear.trim(),
      location: location || 'Delhi NCR',
      guestCount,
      theme: selectedThemeObj.label,
      budgetRange: budgetTier,
      estimatedValueLakhs: budgetObj.estLakhs,
      source: 'Wedding Quiz',
      interestedIn: `Wedding Quiz Blueprint: ${selectedThemeObj.personaTitle}`,
      quizResponses: {
        eventTypes,
        theme: selectedThemeObj.label,
        venueCategory: venueCategory || 'Curated Portfolio',
        location: location || 'Open to Recommendations',
        guestCount,
        budgetTier,
        servicesNeeded,
        personaTitle: selectedThemeObj.personaTitle,
      },
      message: `Quiz Persona: ${selectedThemeObj.personaTitle} · Events: ${eventTypes.join(', ')} · Venue Preference: ${venueCategory || 'Flexible'} in ${location || 'Pan-India'} · Guests: ${guestCount} · Budget: ${budgetTier} · Services (${servicesNeeded.length}): ${servicesNeeded.join(', ')}`,
    });

    showToast(
      `Your ${selectedThemeObj.personaTitle} blueprint has been saved to our concierge CRM.`
    );
    setIsCompleted(true);
  };

  const handleRetake = () => {
    setIsCompleted(false);
    setStep(1);
    setDirection(-1);
    setStepError(null);
  };

  const handleViewMatchingVenues = () => {
    const guestOpt = QUIZ_GUEST_OPTIONS.find((g) => g.label === guestCount);
    applyShortlistAndNavigate(
      {
        location,
        venueCategory,
        guestCount: guestOpt?.filterValue ?? '',
        theme: selectedThemeObj.mappedTheme,
      },
      'venues'
    );
  };

  const progressPercent = isCompleted
    ? 100
    : Math.round((step / TOTAL_STEPS) * 100);

  return (
    <section
      id="celebration-quiz"
      aria-labelledby="wedding-quiz-heading"
      className="relative bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32"
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3.5">
          <div className="inline-flex items-center justify-center gap-2 text-xs tracking-[0.18em] text-[#9A7412] font-semibold uppercase">
            <Flower2 className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
            <span>Interactive Event Quiz</span>
          </div>
          <h2
            id="wedding-quiz-heading"
            className="font-serif text-[clamp(2.35rem,4vw,3.65rem)] leading-[1.08] font-normal text-[#1E1614] text-balance"
          >
            Discover Your{' '}
            <span className="italic text-[#9E1B24]">Celebration Blueprint</span>
          </h2>
          <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed max-w-2xl mx-auto">
            Answer six thoughtful studio questions to unlock your tailored
            wedding aesthetic persona, matched heritage venues, and turnkey
            specialist roadmap.
          </p>
        </div>

        {/* Framed Warm Ivory & Gold Interactive Quiz Card */}
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_24px_55px_-34px_rgba(30,22,20,0.22)]">
          {/* Top Progress Strip */}
          <div className="px-6 sm:px-10 pt-6 pb-5 border-b border-[#C59B27]/25 bg-[#FBF7F0]/75 space-y-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#9E1B24] font-medium">
                <Compass className="w-4 h-4 text-[#C59B27]" strokeWidth={1.6} />
                <span>
                  {isCompleted
                    ? 'Blueprint Unlocked · Personalised Dossier Ready'
                    : `Step ${step} of ${TOTAL_STEPS} · ${STEP_LABELS[step - 1]}`}
                </span>
              </div>
              <span className="text-[#5C4F47] tabular-nums font-medium">
                {progressPercent}% Complete
              </span>
            </div>

            {/* Animated Antique Gold Progress Bar */}
            <div className="h-[3px] w-full bg-[#C59B27]/20 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#9E1B24]"
              />
            </div>

            {/* Subtle Step Breadcrumb Indicator (Desktop) */}
            {!isCompleted && (
              <div className="hidden md:grid grid-cols-6 gap-2 pt-1">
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
                      className={`text-left text-[11px] truncate transition-colors rounded-xl ${
                        active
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
          <div className="p-6 sm:p-10 min-h-[420px] flex flex-col justify-between">
            <AnimatePresence mode="wait" custom={direction}>
              {isCompleted ? (
                <motion.div
                  key="quiz-result"
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-8"
                >
                  {/* Matched Persona Banner */}
                  <div className="bg-[#F3EBE0] border border-[#C59B27]/40 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl">
                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-xs tracking-[0.16em] uppercase text-[#9E1B24] font-semibold inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Your Matched Wedding Style Persona</span>
                      </p>
                      <h3 className="font-serif text-3xl sm:text-4xl text-[#1E1614] leading-tight">
                        {selectedThemeObj.personaTitle}
                      </h3>
                      <p className="text-sm text-[#5C4F47] leading-relaxed">
                        {selectedThemeObj.personaCopy}
                      </p>
                      <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#1E1614] tabular-nums">
                        <span>{location || 'Pan-India'}</span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span>{guestCount} Guests</span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span>{budgetTier}</span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span>{servicesNeeded.length} Curated Services</span>
                      </div>
                    </div>
                    <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                      <MagneticButton
                        type="button"
                        onClick={handleViewMatchingVenues}
                        wrapperClassName="w-full flex"
                        className="w-full min-h-[48px] px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer rounded-xl"
                      >
                        <span>View Matching Venues</span>
                        <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="w-full min-h-[44px] px-4 py-2.5 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs text-[#1E1614] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer rounded-xl"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#9E1B24]" />
                        <span>Retake Blueprint Quiz</span>
                      </button>
                    </div>
                  </div>

                  {/* Top 3 Matched Venues from Live Directory */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-serif text-2xl text-[#1E1614]">
                        Top Recommended Venues for Your Celebration
                      </h4>
                      <span className="text-xs text-[#5C4F47]">
                        Curated live from our {data.venues.length}-property
                        portfolio
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {matchedVenues.map((venue) => (
                        <article
                          key={venue.id}
                          className="group bg-[#FBF7F0] border border-[#C59B27]/35 hover:border-[#9E1B24]/60 transition-colors flex flex-col justify-between rounded-2xl"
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
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  {/* STEP 1: EVENT TYPE */}
                  {step === 1 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Which celebrations are we designing together?
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Select one or multiple occasions to shape your
                          itinerary scope.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {EVENT_TYPE_OPTIONS.map((opt) => {
                          const active = eventTypes.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => toggleEventType(opt.id)}
                              aria-pressed={active}
                              className={`p-5 text-left border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 min-h-[112px] rounded-xl ${
                                active
                                  ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                  : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-serif text-xl font-medium text-[#1E1614] leading-snug">
                                  {opt.label}
                                </span>
                                <span
                                  className={`w-5 h-5 shrink-0 border flex items-center justify-center transition-colors ${
                                    active
                                      ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                                      : 'border-[#C59B27]/50 bg-[#FFFDF9]'
                                  }`}
                                >
                                  {active && (
                                    <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                                  )}
                                </span>
                              </div>
                              <p className="text-xs text-[#5C4F47] leading-relaxed">
                                {opt.note}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 2: AESTHETIC & CELEBRATION THEME */}
                  {step === 2 && (
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Choose your signature aesthetic &amp; atmosphere
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Pick the visual world that feels most authentic to
                          your celebration.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {THEME_OPTIONS.map((opt) => {
                          const active = selectedThemeId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedThemeId(opt.id)}
                              aria-pressed={active}
                              className={`group text-left border transition-all duration-200 cursor-pointer flex flex-col overflow-hidden rounded-xl ${
                                active
                                  ? 'border-[#9E1B24] bg-[#F3EBE0] shadow-[inset_0_0_0_1px_#9E1B24]'
                                  : 'border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24]/60'
                              }`}
                            >
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9DFD1]">
                                <LuxuryImage
                                  src={opt.imageUrl}
                                  alt={opt.label}
                                  sizes="(max-width: 640px) 100vw, 20vw"
                                  className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                                />
                                {active && (
                                  <span className="absolute top-2.5 right-2.5 w-6 h-6 bg-[#9E1B24] text-[#FFFDF9] flex items-center justify-center">
                                    <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                                  </span>
                                )}
                              </div>
                              <div className="p-3.5 space-y-1.5 flex-1">
                                <p className="font-serif text-lg font-medium text-[#1E1614] leading-snug">
                                  {opt.label}
                                </p>
                                <p className="text-[11px] text-[#5C4F47] leading-relaxed">
                                  {opt.mood}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 3: VENUE PREFERENCE & DESTINATION */}
                  {step === 3 && (
                    <div className="space-y-7">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Preferred venue setting &amp; destination
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Choose from our 8 architectural venue categories and
                          22 curated Indian regions.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <p className="text-xs font-medium tracking-[0.1em] uppercase text-[#5C4F47]">
                          Preferred Venue Category (8 Styles)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {VENUE_CATEGORIES.map((cat) => {
                            const active = venueCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setVenueCategory(cat)}
                                aria-pressed={active}
                                className={`min-h-[48px] px-3.5 py-2.5 text-left text-xs border transition-colors cursor-pointer flex items-center justify-between gap-2 rounded-xl ${
                                  active
                                    ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                                    : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                                }`}
                              >
                                <span className="leading-snug">{cat}</span>
                                {active && (
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
                        <label
                          htmlFor="quiz-location-select"
                          className="block text-xs font-medium tracking-[0.1em] uppercase text-[#5C4F47]"
                        >
                          Preferred Location (All 22 Heritage Destinations)
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                          <div className="md:col-span-5 relative">
                            <CustomSelect
                              id="quiz-location-select"
                              value={location}
                              onValueChange={setLocation}
                              className="h-11 border-[#C59B27]/45"
                            >
                              <option value="">
                                Open to Atelier Recommendations
                              </option>
                              {LOCATIONS.map((loc) => (
                                <option key={loc} value={loc}>
                                  {loc}
                                </option>
                              ))}
                            </CustomSelect>
                          </div>

                          <div className="md:col-span-7 flex flex-wrap gap-2">
                            {POPULAR_DESTINATIONS.map((dest) => {
                              const active = location === dest;
                              return (
                                <button
                                  key={dest}
                                  type="button"
                                  onClick={() => setLocation(dest)}
                                  className={`px-3 py-2 text-xs border transition-colors cursor-pointer rounded-xl ${
                                    active
                                      ? 'border-[#C59B27] bg-[#F3EBE0] text-[#9E1B24] font-medium'
                                      : 'border-[#C59B27]/30 bg-[#FFFDF9] text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#1E1614]'
                                  }`}
                                >
                                  {dest}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: SCALE & BUDGET COMFORT */}
                  {step === 4 && (
                    <div className="space-y-8">
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Expected gathering scale &amp; investment comfort
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          This helps our architects calibrate venue capacity and
                          turnkey production proportions.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <p className="text-xs font-medium tracking-[0.1em] uppercase text-[#5C4F47]">
                          Guest Count
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {QUIZ_GUEST_OPTIONS.map((opt) => {
                            const active = guestCount === opt.label;
                            return (
                              <button
                                key={opt.label}
                                type="button"
                                onClick={() => setGuestCount(opt.label)}
                                aria-pressed={active}
                                className={`min-h-[60px] px-4 py-3.5 border text-center transition-colors cursor-pointer rounded-xl ${
                                  active
                                    ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9]'
                                    : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                                }`}
                              >
                                <span className="block font-serif text-2xl tabular-nums leading-tight">
                                  {opt.label}
                                </span>
                                <span
                                  className={`block text-[11px] mt-0.5 ${
                                    active
                                      ? 'text-[#F3DF99]'
                                      : 'text-[#5C4F47]'
                                  }`}
                                >
                                  Guests
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
                        <p className="text-xs font-medium tracking-[0.1em] uppercase text-[#5C4F47]">
                          Estimated Production Budget Tier
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {QUIZ_BUDGET_TIERS.map((tier) => {
                            const active = budgetTier === tier.label;
                            return (
                              <button
                                key={tier.label}
                                type="button"
                                onClick={() => setBudgetTier(tier.label)}
                                aria-pressed={active}
                                className={`min-h-[60px] px-4 py-3.5 border text-center transition-colors cursor-pointer rounded-xl ${
                                  active
                                    ? 'border-[#C59B27] bg-[#F3EBE0] text-[#9E1B24] font-semibold shadow-[inset_0_0_0_1px_#C59B27]'
                                    : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                                }`}
                              >
                                <span className="font-serif text-2xl tabular-nums">
                                  {tier.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 5: SERVICES NEEDED (ALL 14 VENDOR CATEGORIES) */}
                  {step === 5 && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                            Which specialist teams should we orchestrate?
                          </h3>
                          <p className="text-xs sm:text-sm text-[#5C4F47]">
                            Mapped directly to our 14 empaneled Indian wedding
                            disciplines ({servicesNeeded.length} selected).
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setServicesNeeded([...VENDOR_CATEGORIES])
                            }
                            className="px-3 py-1.5 text-xs border border-[#C59B27]/45 bg-[#F3EBE0] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                          >
                            Select All 14 Turnkey
                          </button>
                          <button
                            type="button"
                            onClick={() => setServicesNeeded([])}
                            className="px-3 py-1.5 text-xs text-[#5C4F47] hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {VENDOR_CATEGORIES.map((category) => {
                          const active = servicesNeeded.includes(category);
                          return (
                            <button
                              key={category}
                              type="button"
                              onClick={() => toggleService(category)}
                              aria-pressed={active}
                              className={`min-h-[44px] px-3.5 py-2.5 text-xs border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 rounded-xl ${
                                active
                                  ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                                  : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                              }`}
                            >
                              <span className="truncate">{category}</span>
                              {active && (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 6: UNLOCK YOUR BLUEPRINT — LEAD CAPTURE */}
                  {step === 6 && (
                    <form
                      id="quiz-final-form"
                      onSubmit={handleSubmitBlueprint}
                      noValidate
                      className="space-y-6"
                    >
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Unlock your personalised celebration blueprint
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47]">
                          Share your contact details to reveal your Wedding
                          Style Persona and top matched venues immediately.
                        </p>
                      </div>

                      {/* Live Summary Bar */}
                      <div className="p-4 bg-[#F3EBE0]/80 border border-[#C59B27]/35 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#1E1614] rounded-2xl">
                        <span className="font-medium text-[#9E1B24]">
                          {selectedThemeObj.label}
                        </span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span>{location || 'Flexible Destination'}</span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span className="tabular-nums">
                          {guestCount} Guests
                        </span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span className="tabular-nums">{budgetTier}</span>
                        <span aria-hidden="true" className="text-[#C59B27]">
                          ·
                        </span>
                        <span className="tabular-nums">
                          {servicesNeeded.length} Services
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="quiz-client-name"
                            className="block text-xs font-medium text-[#1E1614] mb-1.5"
                          >
                            Couple / Client Name *
                          </label>
                          <input
                            id="quiz-client-name"
                            type="text"
                            required
                            value={clientName}
                            onChange={(e) => setClientName(e.target.value)}
                            placeholder="e.g., Rhea & Kabir Malhotra"
                            className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quiz-client-phone"
                            className="block text-xs font-medium text-[#1E1614] mb-1.5"
                          >
                            Phone / WhatsApp Number *
                          </label>
                          <input
                            id="quiz-client-phone"
                            type="tel"
                            required
                            value={clientPhone}
                            onChange={(e) => setClientPhone(e.target.value)}
                            placeholder="+91 98110 XXXXX"
                            className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quiz-client-email"
                            className="block text-xs font-medium text-[#1E1614] mb-1.5"
                          >
                            Email Address *
                          </label>
                          <input
                            id="quiz-client-email"
                            type="email"
                            required
                            value={clientEmail}
                            onChange={(e) => setClientEmail(e.target.value)}
                            placeholder="couple@domain.com"
                            className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quiz-event-month"
                            className="block text-xs font-medium text-[#1E1614] mb-1.5"
                          >
                            Tentative Event Month &amp; Year *
                          </label>
                          <input
                            id="quiz-event-month"
                            type="text"
                            required
                            value={eventMonthYear}
                            onChange={(e) => setEventMonthYear(e.target.value)}
                            placeholder="e.g., November 2026 or Feb 2027"
                            className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                          />
                        </div>
                      </div>
                    </form>
                  )}

                  {stepError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#9E1B24] bg-[#9E1B24]/8 border border-[#9E1B24]/30 px-3.5 py-2.5"
                    >
                      {stepError}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Controls (Back / Next / Submit) */}
            {!isCompleted && (
              <div className="pt-8 mt-8 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={step === 1}
                  className="min-h-[44px] px-5 py-2.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed rounded-xl"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                {step < TOTAL_STEPS ? (
                  <MagneticButton
                    type="button"
                    onClick={handleNext}
                    className="min-h-[46px] px-7 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide inline-flex items-center gap-2 transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Continue to {STEP_LABELS[step]}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99]" />
                  </MagneticButton>
                ) : (
                  <MagneticButton
                    type="submit"
                    form="quiz-final-form"
                    className="min-h-[48px] px-7 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide inline-flex items-center gap-2 transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Reveal My Celebration Blueprint</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99]" />
                  </MagneticButton>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
