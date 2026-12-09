'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileSignature,
  Handshake,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
import {
  CELEBRATION_THEMES,
  CelebrationTheme,
  LOCATIONS,
  LocationName,
  MediaGalleryItem,
  PartnerApplication,
  PartnerType,
  VENDOR_CATEGORIES,
  VENDOR_SUBCATEGORIES,
  VendorCategory,
  VENUE_CATEGORIES,
} from '@/lib/twd-types';
import { isSafeMediaUrl } from '@/lib/cloud-media';
import { ImagePickerField } from '@/components/admin/ImagePickerField';
import { MediaGalleryManager } from '@/components/admin/MediaGalleryManager';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface PartnerFormState {
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  venueCategory: string;
  customVenueCategory: string;
  vendorCategory: VendorCategory;
  customVendorCategory: string;
  location: LocationName;
  customLocation: string;
  startingPrice: string;
  priceUnit: string;
  guestCapacity: string;
  minGuests: string;
  maxGuests: string;
  subCategories: string[];
  specificationsText: string;
  themes: CelebrationTheme[];
  description: string;
  logoUrl: string;
  coverImageUrl: string;
  mediaGallery: MediaGalleryItem[];
  consentAccepted: boolean;
  digitalSignature: string;
}

const INITIAL_FORM: PartnerFormState = {
  businessName: '',
  ownerName: '',
  phone: '',
  email: '',
  venueCategory: VENUE_CATEGORIES[0],
  customVenueCategory: '',
  vendorCategory: VENDOR_CATEGORIES[0],
  customVendorCategory: '',
  location: 'Delhi NCR',
  customLocation: '',
  startingPrice: '',
  priceUnit: 'per celebration',
  guestCapacity: '200–700 Guests',
  minGuests: '200',
  maxGuests: '700',
  subCategories: [],
  specificationsText: '',
  themes: ['Royal Heritage', 'Pastel Floral'],
  description: '',
  logoUrl: '',
  coverImageUrl: '',
  mediaGallery: [],
  consentAccepted: false,
  digitalSignature: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function PartnerPortalView() {
  const {
    addPartnerApplication,
    navigateTo,
    showToast,
    venueCategories,
    vendorCategories,
  } = useTWDData();
  const [partnerType, setPartnerType] = useState<PartnerType>('venue');
  const [form, setForm] = useState<PartnerFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<PartnerApplication | null>(
    null
  );
  const [showCustomThemeInput, setShowCustomThemeInput] = useState(false);
  const [customThemeValue, setCustomThemeValue] = useState('');
  const [showCustomSubInput, setShowCustomSubInput] = useState(false);
  const [customSubValue, setCustomSubValue] = useState('');

  const availableSubCategories = useMemo<readonly string[]>(() => {
    return (
      (VENDOR_SUBCATEGORIES as Record<string, readonly string[]>)[
        form.vendorCategory
      ] ?? []
    );
  }, [form.vendorCategory]);

  const handleSwitchType = (nextType: PartnerType) => {
    setPartnerType(nextType);
    setFormError(null);
  };

  const toggleSubCategory = (sub: string) => {
    setForm((prev) => {
      const exists = prev.subCategories.includes(sub);
      return {
        ...prev,
        subCategories: exists
          ? prev.subCategories.filter((item) => item !== sub)
          : [...prev.subCategories, sub],
      };
    });
  };

  const toggleTheme = (theme: CelebrationTheme) => {
    setForm((prev) => {
      const exists = prev.themes.includes(theme);
      return {
        ...prev,
        themes: exists
          ? prev.themes.filter((t) => t !== theme)
          : [...prev.themes, theme],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.businessName.trim().length < 2) {
      setFormError('Please enter your Business or Brand Name.');
      return;
    }
    if (form.ownerName.trim().length < 2) {
      setFormError('Please enter the Owner or Authorized Representative Name.');
      return;
    }
    const cleanPhone = form.phone.trim();
    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setFormError('Please provide a valid 10-digit contact phone number.');
      return;
    }
    const cleanEmail = form.email.trim();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setFormError('Please provide a valid official business email address.');
      return;
    }

    const numericPrice = Number(form.startingPrice);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError(
        partnerType === 'venue'
          ? 'Please enter a valid starting price in ₹ Lakhs (e.g., 25).'
          : 'Please enter a valid starting price in ₹ (e.g., 150000).'
      );
      return;
    }

    if (form.description.trim().length < 24) {
      setFormError(
        'Please provide a detailed description of your venue or craft (at least 24 characters).'
      );
      return;
    }

    if (form.logoUrl && !isSafeMediaUrl(form.logoUrl)) {
      setFormError('Brand logo URL must be a valid https:// or uploaded image.');
      return;
    }
    if (form.coverImageUrl && !isSafeMediaUrl(form.coverImageUrl)) {
      setFormError('Cover photo URL must be a valid https:// or uploaded image.');
      return;
    }

    const resolvedCategory =
      partnerType === 'venue'
        ? form.venueCategory === '__other__'
          ? form.customVenueCategory.trim()
          : form.venueCategory
        : form.vendorCategory === '__other__'
          ? form.customVendorCategory.trim()
          : form.vendorCategory;

    if (!resolvedCategory) {
      setFormError(
        `Please specify your custom ${partnerType === 'venue' ? 'venue' : 'vendor'} category.`
      );
      return;
    }

    const resolvedLocation =
      form.location === '__other__'
        ? form.customLocation.trim()
        : form.location;

    if (!resolvedLocation) {
      setFormError('Please specify your custom city / destination.');
      return;
    }

    if (!form.consentAccepted) {
      setFormError(
        'Please review and check the Partner Listing & Brand Display Terms box to authorize your listing.'
      );
      return;
    }

    if (form.digitalSignature.trim().length < 3) {
      setFormError(
        'Please type your Full Legal Name in the Digital Signature box to execute the authorization.'
      );
      return;
    }

    const parsedSpecs = form.specificationsText
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const minG = Math.max(20, Number(form.minGuests) || 100);
    const maxG = Math.max(minG, Number(form.maxGuests) || 500);
    const nowIso = new Date().toISOString();

    const coverFallback =
      form.coverImageUrl.trim() ||
      form.mediaGallery.find((m) => m.type === 'image')?.url ||
      (partnerType === 'venue'
        ? '/images/hero-destination-palace.jpg'
        : '/images/scenography-mandap.jpg');

    const created = addPartnerApplication({
      partnerType,
      businessName: form.businessName.trim(),
      ownerName: form.ownerName.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      category: resolvedCategory,
      location: resolvedLocation,
      startingPrice: numericPrice,
      priceUnit:
        partnerType === 'vendor'
          ? form.priceUnit.trim() || 'per celebration'
          : 'per event (₹ Lakhs)',
      guestCapacity:
        partnerType === 'venue'
          ? form.guestCapacity.trim() || `${minG}–${maxG} Guests`
          : undefined,
      minGuests: partnerType === 'venue' ? minG : undefined,
      maxGuests: partnerType === 'venue' ? maxG : undefined,
      subCategories: partnerType === 'vendor' ? form.subCategories : [],
      specifications: parsedSpecs,
      themes:
        partnerType === 'venue' && form.themes.length > 0
          ? form.themes
          : ['Royal Heritage'],
      description: form.description.trim(),
      logoUrl: form.logoUrl.trim(),
      coverImageUrl: coverFallback,
      mediaGallery: form.mediaGallery,
      consentAccepted: true,
      digitalSignature: form.digitalSignature.trim(),
      signedAt: nowIso,
    });

    setSubmittedApp(created);
    showToast(
      `Partner application received for "${created.businessName}". Our curation team will verify shortly.`
    );
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (submittedApp) {
    return (
      <section className="relative overflow-x-clip bg-[#FBF7F0] text-[#1E1614] pt-28 sm:pt-36 pb-24 min-h-screen">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-14 sm:top-16 overflow-x-clip z-10"
        >
          <AmbientFloralVideo
            src={FLORAL_VIDEOS.flower5}
            className="absolute top-0 left-0 w-28 sm:w-44 lg:w-56 opacity-85"
          />
          <AmbientFloralVideo
            src={FLORAL_VIDEOS.flower1}
            className="absolute top-0 right-0 w-28 sm:w-44 lg:w-56 opacity-85"
          />
        </div>

        <div className="relative z-20 max-w-3xl mx-auto px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="bg-[#FFFDF9] border border-[#C59B27]/55 p-8 sm:p-12 shadow-[0_24px_60px_-28px_rgba(30,22,20,0.22)] space-y-8 rounded-3xl"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 border border-[#C59B27]/70 bg-[#F3EBE0] flex items-center justify-center rounded-2xl">
                <CheckCircle2
                  className="w-8 h-8 text-[#9E1B24]"
                  strokeWidth={1.5}
                />
              </div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#9E1B24] font-medium">
                Partner Onboarding Dossier Logged
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#1E1614] leading-tight">
                Application Received — Our Curation Team will verify and get in
                touch
              </h1>
              <p className="text-sm text-[#5C4F47] max-w-xl leading-relaxed">
                Thank you,{' '}
                <span className="font-medium text-[#1E1614]">
                  {submittedApp.ownerName}
                </span>
                . Your{' '}
                {submittedApp.partnerType === 'venue' ? 'Venue' : 'Vendor'}{' '}
                profile for{' '}
                <span className="font-medium text-[#1E1614]">
                  {submittedApp.businessName}
                </span>{' '}
                has been queued for curation verification with your signed brand
                authorization on record.
              </p>
            </div>

            {/* Signed Authorization Receipt */}
            <div className="bg-[#FBF7F0] border border-[#C59B27]/35 p-6 space-y-4 rounded-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[#5C4F47] uppercase tracking-[0.1em] text-[10px]">
                    Reference ID
                  </p>
                  <p className="font-medium text-[#1E1614] mt-0.5 tabular-nums">
                    {submittedApp.id}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C4F47] uppercase tracking-[0.1em] text-[10px]">
                    Verification Status
                  </p>
                  <p className="font-medium text-[#9E1B24] mt-0.5">
                    {submittedApp.status}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C4F47] uppercase tracking-[0.1em] text-[10px]">
                    Category &amp; Destination
                  </p>
                  <p className="font-medium text-[#1E1614] mt-0.5">
                    {submittedApp.category} · {submittedApp.location}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C4F47] uppercase tracking-[0.1em] text-[10px]">
                    Authorized Digital Signature
                  </p>
                  <p className="font-signature text-3xl text-[#1E1614] leading-none mt-1">
                    {submittedApp.digitalSignature}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="w-full sm:w-auto px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer rounded-xl"
              >
                <span>Return to Homepage</span>
                <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedApp(null);
                  setForm(INITIAL_FORM);
                }}
                className="w-full sm:w-auto px-6 py-3 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer rounded-xl"
              >
                Submit Another Listing
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-x-clip bg-[#FBF7F0] text-[#1E1614] pt-28 sm:pt-32 pb-24">
      {/* Ambient Bougainvillea Corner Cascades: Top-Left = flower-5, Top-Right = flower-1 */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-14 sm:top-16 overflow-x-clip z-10"
      >
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.flower5}
          className="absolute top-0 left-0 w-24 sm:w-40 md:w-52 lg:w-64 opacity-85"
        />
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.flower1}
          className="absolute top-0 right-0 w-24 sm:w-40 md:w-52 lg:w-64 opacity-85"
        />
      </div>

      <div className="relative z-20 max-w-5xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Editorial Header */}
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#9E1B24] font-medium">
            <Handshake className="w-4 h-4 text-[#C59B27]" strokeWidth={1.6} />
            <span>The Wedding Dreams® Partner Network</span>
          </div>
          <h1 className="font-serif text-[clamp(2.4rem,4.8vw,4rem)] leading-[1.06] font-normal text-[#1E1614]">
            Become a Verified{' '}
            <span className="italic text-[#9E1B24]">Luxury Partner</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed">
            List your heritage palace, wedding estate, or master wedding craft
            on India&apos;s curated luxury wedding atelier. Every submission is
            personally verified by our curation desk before going live in our
            client directories and bespoke proposals.
          </p>
        </header>

        {/* Luxury Partner Type Switcher */}
        <div className="max-w-xl mx-auto bg-[#F3EBE0] border border-[#C59B27]/40 p-1.5 grid grid-cols-2 gap-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => handleSwitchType('venue')}
            aria-pressed={partnerType === 'venue'}
            className={`py-3.5 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer rounded-xl ${
              partnerType === 'venue'
                ? 'bg-[#9E1B24] text-[#FFFDF9] shadow-[0_10px_24px_-12px_rgba(158,27,36,0.55)]'
                : 'bg-[#FFFDF9]/85 text-[#1E1614] hover:text-[#9E1B24]'
            }`}
          >
            <Building2
              className={`w-4 h-4 ${
                partnerType === 'venue' ? 'text-[#F3DF99]' : 'text-[#C59B27]'
              }`}
              strokeWidth={1.7}
            />
            <span>Register a Venue</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchType('vendor')}
            aria-pressed={partnerType === 'vendor'}
            className={`py-3.5 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer rounded-xl ${
              partnerType === 'vendor'
                ? 'bg-[#9E1B24] text-[#FFFDF9] shadow-[0_10px_24px_-12px_rgba(158,27,36,0.55)]'
                : 'bg-[#FFFDF9]/85 text-[#1E1614] hover:text-[#9E1B24]'
            }`}
          >
            <Sparkles
              className={`w-4 h-4 ${
                partnerType === 'vendor' ? 'text-[#F3DF99]' : 'text-[#C59B27]'
              }`}
              strokeWidth={1.7}
            />
            <span>Register as a Vendor</span>
          </button>
        </div>

        {/* Comprehensive Partner Onboarding Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_24px_60px_-30px_rgba(30,22,20,0.18)] divide-y divide-[#C59B27]/25"
        >
          {/* SECTION 1: Business & Representative Identity */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                01 · Brand &amp; Representative Credentials
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                {partnerType === 'venue'
                  ? 'Venue Property & Management Details'
                  : 'Vendor Studio & Authorized Representative'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="partner-business-name"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  Business / Brand Name *
                </label>
                <input
                  id="partner-business-name"
                  type="text"
                  required
                  value={form.businessName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, businessName: e.target.value }))
                  }
                  placeholder={
                    partnerType === 'venue'
                      ? 'e.g., Suryagarh Heritage Courtyard'
                      : 'e.g., Zari & Marigold Couture Decor'
                  }
                  className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-owner-name"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  Owner / Authorized Representative Name *
                </label>
                <input
                  id="partner-owner-name"
                  type="text"
                  required
                  value={form.ownerName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, ownerName: e.target.value }))
                  }
                  placeholder="Full name of founder, GM, or authorized director"
                  className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-phone"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="partner-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="+91 98712 XXXXX"
                  className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-email"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  Official Business Email *
                </label>
                <input
                  id="partner-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="partnerships@yourbrand.in"
                  className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Classification, Pricing & Specifications */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                02 · Category, Location &amp; Commercial Specifications
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                {partnerType === 'venue'
                  ? 'Venue Classification & Capacity'
                  : 'Craft Discipline & Sub-Categories'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label
                  htmlFor="partner-category"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  {partnerType === 'venue'
                    ? 'Venue Category (8 Styles) *'
                    : 'Vendor Category (14 Disciplines) *'}
                </label>
                {partnerType === 'venue' ? (
                  <>
                    <CustomSelect
                      id="partner-category"
                      value={form.venueCategory}
                      onValueChange={(value) =>
                        setForm((p) => ({ ...p, venueCategory: value }))
                      }
                      className="h-11 text-xs sm:text-sm"
                    >
                      {venueCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value="__other__">Other (Specify)</option>
                    </CustomSelect>
                    {form.venueCategory === '__other__' ? (
                      <input
                        type="text"
                        value={form.customVenueCategory}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            customVenueCategory: e.target.value,
                          }))
                        }
                        placeholder="Specify venue category (e.g., Heritage Haveli)"
                        className="mt-2 w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                      />
                    ) : null}
                  </>
                ) : (
                  <>
                    <CustomSelect
                      id="partner-category"
                      value={form.vendorCategory}
                      onValueChange={(value) =>
                        setForm((p) => ({
                          ...p,
                          vendorCategory: value as VendorCategory,
                          subCategories: [],
                        }))
                      }
                      className="h-11 text-xs sm:text-sm"
                    >
                      {vendorCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value="__other__">Other (Specify)</option>
                    </CustomSelect>
                    {form.vendorCategory === '__other__' ? (
                      <input
                        type="text"
                        value={form.customVendorCategory}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            customVendorCategory: e.target.value,
                          }))
                        }
                        placeholder="Specify vendor category (e.g., Mehendi Couture)"
                        className="mt-2 w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                      />
                    ) : null}
                  </>
                )}
              </div>

              <div>
                <label
                  htmlFor="partner-location"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  Primary Destination (Pan-India) *
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <CustomSelect
                    id="partner-location"
                    value={form.location}
                    onValueChange={(value) =>
                      setForm((p) => ({
                        ...p,
                        location: value as LocationName,
                      }))
                    }
                    className="h-11 pl-8 text-xs sm:text-sm"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                    <option value="__other__">Other (Specify)</option>
                  </CustomSelect>
                </div>
                {form.location === '__other__' ? (
                  <input
                    type="text"
                    value={form.customLocation}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, customLocation: e.target.value }))
                    }
                    placeholder="Specify city / region (e.g., Goa, Mumbai, Shimla)"
                    className="mt-2 w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                  />
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="partner-price"
                  className="block text-xs font-medium text-[#1E1614] mb-1.5"
                >
                  {partnerType === 'venue'
                    ? 'Starting Price (₹ in Lakhs) *'
                    : 'Starting Price (₹ INR) *'}
                </label>
                <input
                  id="partner-price"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={form.startingPrice}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, startingPrice: e.target.value }))
                  }
                  placeholder={partnerType === 'venue' ? 'e.g., 28' : 'e.g., 250000'}
                  className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>
            </div>

            {/* Venue-Specific Fields */}
            {partnerType === 'venue' ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="partner-guest-cap"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Guest Capacity Label *
                    </label>
                    <input
                      id="partner-guest-cap"
                      type="text"
                      value={form.guestCapacity}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, guestCapacity: e.target.value }))
                      }
                      placeholder="e.g., 250–900 Guests"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-min-guests"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Minimum Guests
                    </label>
                    <input
                      id="partner-min-guests"
                      type="number"
                      min={20}
                      value={form.minGuests}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, minGuests: e.target.value }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-max-guests"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Maximum Guests
                    </label>
                    <input
                      id="partner-max-guests"
                      type="number"
                      min={20}
                      value={form.maxGuests}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, maxGuests: e.target.value }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#1E1614]">
                    Ideal Celebration Themes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ...CELEBRATION_THEMES,
                      ...form.themes.filter(
                        (t) => !(CELEBRATION_THEMES as readonly string[]).includes(t)
                      ),
                    ].map((theme) => {
                      const active = form.themes.includes(theme);
                      return (
                        <button
                          key={theme}
                          type="button"
                          onClick={() => toggleTheme(theme)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                            active
                              ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                              : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 text-[#F3DF99]" />}
                          <span>{theme}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowCustomThemeInput((v) => !v)}
                      className="px-3 py-1.5 text-xs border border-dashed border-[#C59B27] bg-[#FBF7F0] text-[#7A1620] hover:bg-[#F3EBE0] transition-colors cursor-pointer rounded-xl"
                    >
                      + Other (Specify)
                    </button>
                  </div>
                  {showCustomThemeInput ? (
                    <div className="flex gap-2 pt-1 max-w-md">
                      <input
                        type="text"
                        value={customThemeValue}
                        onChange={(e) => setCustomThemeValue(e.target.value)}
                        placeholder="Specify custom aesthetic / theme..."
                        className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = customThemeValue.trim();
                          if (!clean) return;
                          if (!form.themes.includes(clean)) {
                            setForm((p) => ({
                              ...p,
                              themes: [...p.themes, clean],
                            }));
                          }
                          setCustomThemeValue('');
                          setShowCustomThemeInput(false);
                        }}
                        className="px-3.5 h-9 rounded-xl bg-[#7A1620] text-[#FFFDF9] text-xs font-medium hover:bg-[#5F1018] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              /* Vendor-Specific Fields */
              <div className="space-y-5">
                <div className="max-w-sm">
                  <label
                    htmlFor="partner-price-unit"
                    className="block text-xs font-medium text-[#1E1614] mb-1.5"
                  >
                    Pricing Basis / Unit
                  </label>
                  <input
                    id="partner-price-unit"
                    type="text"
                    value={form.priceUnit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, priceUnit: e.target.value }))
                    }
                    placeholder="e.g., per celebration, per plate, per event"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#1E1614]">
                    Select Sub-Categories ({form.vendorCategory})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ...availableSubCategories,
                      ...form.subCategories.filter(
                        (s) => !availableSubCategories.includes(s)
                      ),
                    ].map((sub) => {
                      const active = form.subCategories.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubCategory(sub)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                            active
                              ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                              : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 text-[#F3DF99]" />}
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowCustomSubInput((v) => !v)}
                      className="px-3 py-1.5 text-xs border border-dashed border-[#C59B27] bg-[#FBF7F0] text-[#7A1620] hover:bg-[#F3EBE0] transition-colors cursor-pointer rounded-xl"
                    >
                      + Other (Specify)
                    </button>
                  </div>
                  {showCustomSubInput ? (
                    <div className="flex gap-2 pt-1 max-w-md">
                      <input
                        type="text"
                        value={customSubValue}
                        onChange={(e) => setCustomSubValue(e.target.value)}
                        placeholder="Specify custom sub-category..."
                        className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = customSubValue.trim();
                          if (!clean) return;
                          if (!form.subCategories.includes(clean)) {
                            setForm((p) => ({
                              ...p,
                              subCategories: [...p.subCategories, clean],
                            }));
                          }
                          setCustomSubValue('');
                          setShowCustomSubInput(false);
                        }}
                        className="px-3.5 h-9 rounded-xl bg-[#7A1620] text-[#FFFDF9] text-xs font-medium hover:bg-[#5F1018] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="partner-specs"
                className="block text-xs font-medium text-[#1E1614] mb-1.5"
              >
                {partnerType === 'venue'
                  ? 'Key Amenities & Property Specifications (comma-separated)'
                  : 'Signature Specialties & Production Highlights (comma-separated)'}
              </label>
              <input
                id="partner-specs"
                type="text"
                value={form.specificationsText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, specificationsText: e.target.value }))
                }
                placeholder={
                  partnerType === 'venue'
                    ? 'e.g., 65 Heritage Suites, 4-Acre Lawn, Helipad Access, Valet for 400 Cars, Bridal Villas'
                    : 'e.g., Custom Architectural Mandaps, Fresh Imported Florals, Pan-India Destination Rigging'
                }
                className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
              />
            </div>

            <div>
              <label
                htmlFor="partner-description"
                className="block text-xs font-medium text-[#1E1614] mb-1.5"
              >
                Detailed Editorial Description *
              </label>
              <textarea
                id="partner-description"
                rows={4}
                required
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder={
                  partnerType === 'venue'
                    ? 'Describe your architecture, lawns, suites, hospitality standards, and what makes celebrations here unforgettable...'
                    : 'Describe your studio heritage, signature craft, production capacity, and destination wedding experience...'
                }
                className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24] rounded-xl"
              />
            </div>
          </div>

          {/* SECTION 3: Brand Logo, Cover Image & Portfolio Gallery */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                03 · Brand Identity &amp; Portfolio Media
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                Logo, Signature Cover &amp; Walkthrough Media
              </h2>
              <p className="text-xs text-[#5C4F47]">
                Photos upload directly to Supabase Storage and portfolio films
                (up to 100 MB, 30s recommended) upload to Cloudinary with instant
                local fallback preview.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ImagePickerField
                label="Brand Logo (PNG / SVG / WebP)"
                value={form.logoUrl}
                onChange={(url) => setForm((p) => ({ ...p, logoUrl: url }))}
                fallbackImage=""
                aspectClass="aspect-[16/9]"
                storageFolder="images/partners/logos"
                optimizeOptions={{
                  maxWidth: 800,
                  maxHeight: 400,
                  quality: 0.9,
                  preserveTransparency: true,
                }}
                helperText="Upload your official brand mark or emblem (optional, recommended for verified partner badge)."
              />

              <ImagePickerField
                label="Primary Cover Photograph *"
                value={form.coverImageUrl}
                onChange={(url) =>
                  setForm((p) => ({ ...p, coverImageUrl: url }))
                }
                fallbackImage={
                  partnerType === 'venue'
                    ? '/images/hero-destination-palace.jpg'
                    : '/images/scenography-mandap.jpg'
                }
                aspectClass="aspect-[16/9]"
                storageFolder="images/partners/covers"
                helperText="Hero photograph shown on your directory card once verified and published."
              />
            </div>

            <MediaGalleryManager
              label="Portfolio Photos & Walkthrough Videos"
              items={form.mediaGallery}
              onChange={(next) => setForm((p) => ({ ...p, mediaGallery: next }))}
              fallbackPoster={
                form.coverImageUrl ||
                (partnerType === 'venue'
                  ? '/images/hero-destination-palace.jpg'
                  : '/images/scenography-mandap.jpg')
              }
              onNotify={showToast}
            />
          </div>

          {/* SECTION 4: Brand Authorization Consent & Typed Digital Signature */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6 bg-[#F3EBE0]/45">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 border border-[#C59B27]/60 bg-[#FFFDF9] flex items-center justify-center shrink-0">
                <FileSignature
                  className="w-5 h-5 text-[#9E1B24]"
                  strokeWidth={1.6}
                />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                  04 · Legal Authorization &amp; Digital Signature
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  Partner Listing &amp; Brand Display Consent
                </h2>
              </div>
            </div>

            {/* Bordered Legal Consent Box */}
            <div className="bg-[#FFFDF9] border border-[#C59B27]/55 p-5 sm:p-6 space-y-4 rounded-2xl">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                <ShieldCheck className="w-4 h-4 text-[#C59B27]" />
                <span>Brand Display &amp; Representation Authorization</span>
              </div>
              <p className="text-xs sm:text-sm text-[#1E1614] leading-relaxed">
                By submitting this Partner Application, I confirm that I am an
                authorized representative of{' '}
                <span className="font-semibold">
                  {form.businessName.trim() || 'the named business/property'}
                </span>{' '}
                and explicitly grant{' '}
                <span className="font-semibold">The Wedding Dreams®</span>{' '}
                permission to verify and publish our{' '}
                {partnerType === 'venue' ? 'venue' : 'vendor'} profile,
                showcase our brand logo, portfolio photographs, walkthrough
                videos, specifications, and indicative pricing on the platform,
                and feature our brand in curated client wedding proposals. I
                warrant that all submitted media is free of third-party
                copyright restrictions and may request profile updates or
                removal at any time via official written notice.
              </p>

              <label className="flex items-start gap-3 pt-3 border-t border-[#C59B27]/25 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      consentAccepted: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-[#9E1B24] cursor-pointer shrink-0"
                />
                <span className="text-xs sm:text-sm font-medium text-[#1E1614]">
                  I agree to the Partner Listing &amp; Brand Display Terms. *
                </span>
              </label>
            </div>

            {/* Typed Digital Signature Input + Live Calligraphic Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-6 space-y-2">
                <label
                  htmlFor="partner-digital-signature"
                  className="block text-xs font-medium text-[#1E1614]"
                >
                  Typed Digital Signature (Full Legal Name) *
                </label>
                <input
                  id="partner-digital-signature"
                  type="text"
                  required
                  value={form.digitalSignature}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      digitalSignature: e.target.value,
                    }))
                  }
                  placeholder="Type your Full Legal Name to sign..."
                  className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
                <p className="text-[11px] text-[#5C4F47] leading-relaxed">
                  Typing your full legal name above constitutes a legally
                  binding electronic signature authorizing The Wedding Dreams®
                  to display your brand logo, pricing, and portfolio upon
                  verification.
                </p>
              </div>

              {/* Refined Calligraphic Signature Preview Box */}
              <div className="lg:col-span-6 bg-[#FFFDF9] border border-[#C59B27]/55 p-4 flex flex-col justify-between min-h-[116px] rounded-2xl">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#5C4F47]">
                  <span>Calligraphic Signature Preview</span>
                  <span className="text-[#C59B27]">
                    {new Date().toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="py-2 border-b border-[#C59B27]/35 min-h-[52px] flex items-end">
                  {form.digitalSignature.trim() ? (
                    <span className="font-signature text-4xl text-[#1E1614] leading-none break-all">
                      {form.digitalSignature}
                    </span>
                  ) : (
                    <span className="font-serif italic text-base text-[#5C4F47]/55">
                      Your digital signature will appear here...
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#5C4F47] pt-1.5">
                  Authorized Signatory ·{' '}
                  {form.businessName.trim() || 'Partner Applicant'}
                </p>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 bg-[#FFFDF9] border border-[#9E1B24]/55 text-xs text-[#9E1B24] font-medium rounded-2xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-[#5C4F47]">
                All partner submissions are logged securely for concierge
                verification before public listing.
              </p>

              <MagneticButton
                type="submit"
                className="group w-full sm:w-auto px-8 py-4 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-wide inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap rounded-xl"
              >
                <span>Submit Partner Application</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.8}
                />
              </MagneticButton>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
