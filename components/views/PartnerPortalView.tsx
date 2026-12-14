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
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { runSubmissionGuard } from '@/lib/submission-guard';
import {
  INITIAL_VENUE_FORM_FIELDS,
  VenueBrochureUploadField,
  VenueFormFieldsState,
  VenueOnboardingConsentBox,
  VenueOnboardingPrimarySections,
  mapVenueGuestRange,
  mapVenueStartingLakhs,
} from '@/components/partner/VenueOnboardingSections';
import {
  INITIAL_VENDOR_FORM_FIELDS,
  VendorFormFieldsState,
  VendorOnboardingConsentBox,
  VendorOnboardingPrimarySections,
  deriveVendorPrimaryCategories,
  mapVendorStartingPriceINR,
} from '@/components/partner/VendorOnboardingSections';
import { VerificationProofUploadField } from '@/components/partner/VerificationProofUploadField';
import {
  DUPLICATE_PARTNER_ERROR,
  normalizeBusinessName,
  normalizeCity,
  normalizeEmail,
  normalizeMapsUrl,
  normalizePhone10,
} from '@/lib/partner-dedupe';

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
    data,
    addPartnerApplication,
    navigateTo,
    showToast,
  } = useTWDData();
  const [partnerType, setPartnerType] = useState<PartnerType>('venue');
  const [form, setForm] = useState<PartnerFormState>(INITIAL_FORM);
  const [venueForm, setVenueForm] = useState<VenueFormFieldsState>(
    INITIAL_VENUE_FORM_FIELDS
  );
  const [vendorForm, setVendorForm] = useState<VendorFormFieldsState>(
    INITIAL_VENDOR_FORM_FIELDS
  );
  const [verificationProofUrl, setVerificationProofUrl] = useState('');
  const [verificationProofName, setVerificationProofName] = useState('');
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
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

  const checkDuplicatePartner = async (candidate: {
    businessName: string;
    city: string;
    phone: string;
    email: string;
    googleMapsLink?: string;
  }): Promise<boolean> => {
    const tPhone = normalizePhone10(candidate.phone);
    const tEmail = normalizeEmail(candidate.email);
    const tName = normalizeBusinessName(candidate.businessName);
    const tCity = normalizeCity(candidate.city);
    const tMaps = normalizeMapsUrl(candidate.googleMapsLink);

    // 1. Local in-memory check (venues, vendors, non-rejected partnerApplications)
    const localHit =
      data.partnerApplications.some((app) => {
        if (app.status === 'Rejected') return false;
        if (tPhone && normalizePhone10(app.phone) === tPhone) return true;
        if (tEmail && normalizeEmail(app.email) === tEmail) return true;
        if (
          tName &&
          tCity &&
          normalizeBusinessName(app.businessName) === tName &&
          normalizeCity(app.location) === tCity
        ) {
          return true;
        }
        const appMaps = normalizeMapsUrl(
          app.venueOnboardingDetails?.googleMapsLink
        );
        if (tMaps && appMaps && appMaps === tMaps) return true;
        return false;
      }) ||
      (Boolean(tName && tCity) &&
        (data.venues.some(
          (v) =>
            normalizeBusinessName(v.name) === tName &&
            normalizeCity(v.location) === tCity
        ) ||
          data.vendors.some(
            (v) =>
              normalizeBusinessName(v.name) === tName &&
              normalizeCity(v.location) === tCity
          )));

    if (localHit) return true;

    // 2. Server-side Supabase check across partner_applications, venues & vendors
    try {
      const res = await fetch('/api/partner/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidate),
      });
      if (res.ok) {
        const json = (await res.json()) as { duplicate?: boolean };
        if (json.duplicate) return true;
      }
    } catch {
      // Non-blocking fallback if offline
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (partnerType === 'venue') {
      if (venueForm.propertyName.trim().length < 2) {
        setFormError('Please enter your Venue / Property Name.');
        return;
      }

      const resolvedVenueCategories = [
        ...venueForm.categories,
        ...(venueForm.otherCategoryChecked && venueForm.customCategory.trim()
          ? [venueForm.customCategory.trim()]
          : []),
      ];
      if (resolvedVenueCategories.length === 0) {
        setFormError('Please select at least one Venue Category.');
        return;
      }

      const resolvedCity =
        venueForm.city === '__other__'
          ? venueForm.customCity.trim()
          : venueForm.city;
      if (!resolvedCity) {
        setFormError('Please select or specify your City / Region.');
        return;
      }

      if (venueForm.address.trim().length < 5) {
        setFormError('Please enter the complete Venue Address.');
        return;
      }

      if (venueForm.contactNameAndDesignation.trim().length < 2) {
        setFormError('Please enter the Contact Person Name & Designation.');
        return;
      }

      const rawDigits = venueForm.phone.replace(/\D/g, '');
      const normalized10 =
        rawDigits.length === 12 && rawDigits.startsWith('91')
          ? rawDigits.slice(2)
          : rawDigits;
      if (!/^[6-9]\d{9}$/.test(normalized10)) {
        setFormError('Please enter a valid 10-digit mobile number.');
        return;
      }

      const cleanEmail = venueForm.email.trim();
      if (!EMAIL_PATTERN.test(cleanEmail)) {
        setFormError('Please provide a valid Official Email ID.');
        return;
      }

      const resolvedSpaces = [
        ...venueForm.eventSpaces,
        ...(venueForm.otherSpaceChecked && venueForm.customSpace.trim()
          ? [venueForm.customSpace.trim()]
          : []),
      ];
      if (resolvedSpaces.length === 0) {
        setFormError('Please select at least one Event Space available at your venue.');
        return;
      }

      const resolvedPerPlate =
        venueForm.perPlateOption === 'Other'
          ? venueForm.customPerPlatePrice.trim()
          : venueForm.perPlateOption;
      if (!resolvedPerPlate) {
        setFormError('Please specify your Starting Per-Plate or Rental Price.');
        return;
      }

      if (venueForm.decorAndAlcoholPolicies.length === 0) {
        setFormError('Please select at least one Decor & Alcohol Policy option.');
        return;
      }

      if (venueForm.parkingAndValet.length === 0) {
        setFormError('Please select at least one Parking & Valet option.');
        return;
      }

      if (form.logoUrl && !isSafeMediaUrl(form.logoUrl)) {
        setFormError('Brand logo URL must be a valid https:// or uploaded image.');
        return;
      }

      const hasCover =
        Boolean(form.coverImageUrl.trim()) ||
        form.mediaGallery.some((m) => m.type === 'image');
      if (!hasCover) {
        setFormError('Please upload or provide a Primary Cover Photograph for your venue.');
        return;
      }
      if (form.coverImageUrl && !isSafeMediaUrl(form.coverImageUrl)) {
        setFormError('Cover photo URL must be a valid https:// or uploaded image.');
        return;
      }

      if (!form.consentAccepted) {
        setFormError(
          'Please read and agree to the Terms & Conditions for Venue Onboarding.'
        );
        return;
      }
      if (form.digitalSignature.trim().length < 3) {
        setFormError(
          'Please enter the Authorized Signatory Full Legal Name to digitally sign.'
        );
        return;
      }

      const { min, max } = mapVenueGuestRange(venueForm.guestCapacityOption);
      const approxLakhs = mapVenueStartingLakhs(
        venueForm.perPlateOption,
        venueForm.customPerPlatePrice
      );

      setIsCheckingDuplicate(true);
      const guard = await runSubmissionGuard('partner-onboarding', turnstileToken);
      if (!guard.ok) {
        setIsCheckingDuplicate(false);
        setFormError(guard.error || 'Submission blocked. Please try again.');
        return;
      }
      const isDupVenue = await checkDuplicatePartner({
        businessName: venueForm.propertyName.trim(),
        city: resolvedCity,
        phone: normalized10,
        email: cleanEmail,
        googleMapsLink: venueForm.googleMapsLink.trim(),
      });
      setIsCheckingDuplicate(false);
      if (isDupVenue) {
        setFormError(DUPLICATE_PARTNER_ERROR);
        return;
      }

      const nowIso = new Date().toISOString();
      const coverUrl =
        form.coverImageUrl.trim() ||
        form.mediaGallery.find((m) => m.type === 'image')?.url ||
        '/images/hero-destination-palace.jpg';

      const compiledSpecs = [
        ...resolvedSpaces,
        venueForm.roomInventory,
        venueForm.cateringPolicy,
        ...venueForm.parkingAndValet,
      ];

      const compiledDescription = `${venueForm.propertyName.trim()} (${resolvedVenueCategories.join(', ')}) located at ${venueForm.address.trim()}, ${resolvedCity}. Capacity: ${venueForm.guestCapacityOption} · Stay: ${venueForm.roomInventory} · Pricing: ${resolvedPerPlate}. Catering: ${venueForm.cateringPolicy}.`;

      const created = addPartnerApplication({
        partnerType: 'venue',
        businessName: venueForm.propertyName.trim(),
        ownerName: venueForm.contactNameAndDesignation.trim(),
        phone: `+91 ${normalized10}`,
        email: cleanEmail,
        category: resolvedVenueCategories.join(', '),
        location: resolvedCity,
        startingPrice: approxLakhs,
        priceUnit: resolvedPerPlate,
        guestCapacity: venueForm.guestCapacityOption,
        minGuests: min,
        maxGuests: max,
        subCategories: resolvedSpaces,
        specifications: compiledSpecs,
        themes: ['Royal Heritage'],
        description: compiledDescription,
        logoUrl: form.logoUrl.trim(),
        coverImageUrl: coverUrl,
        mediaGallery: form.mediaGallery,
        verification_proof_url: verificationProofUrl || undefined,
        verification_proof_name: verificationProofName || undefined,
        venueOnboardingDetails: {
          categories: resolvedVenueCategories,
          address: venueForm.address.trim(),
          googleMapsLink: venueForm.googleMapsLink.trim() || undefined,
          contactDesignation: venueForm.contactNameAndDesignation.trim(),
          socialOrWebsiteLink: venueForm.socialOrWebsiteLink.trim() || undefined,
          eventSpaces: resolvedSpaces,
          roomInventory: venueForm.roomInventory,
          perPlatePriceRange: resolvedPerPlate,
          cateringPolicy: venueForm.cateringPolicy,
          decorAndAlcoholPolicies: venueForm.decorAndAlcoholPolicies,
          parkingAndValet: venueForm.parkingAndValet,
          brochurePdfUrl: venueForm.brochurePdfUrl || undefined,
          brochureFileName: venueForm.brochureFileName || undefined,
          tc_accepted: true,
          signed_by: form.digitalSignature.trim(),
          signed_at: nowIso,
        },
        consentAccepted: true,
        digitalSignature: form.digitalSignature.trim(),
        signedAt: nowIso,
      });

      setSubmittedApp(created);
      showToast(
        `Venue onboarding application received for "${created.businessName}". Our curation team will verify shortly.`
      );
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (vendorForm.brandName.trim().length < 2) {
      setFormError('Please enter your Brand Name / Business Name.');
      return;
    }

    const resolvedSubcategories = [
      ...vendorForm.selectedSubcategories,
      ...(vendorForm.otherSubcategoryChecked &&
      vendorForm.customSubcategory.trim()
        ? [vendorForm.customSubcategory.trim()]
        : []),
    ];
    if (resolvedSubcategories.length === 0) {
      setFormError('Please select at least one Vendor Subcategory.');
      return;
    }

    if (vendorForm.serviceableCities.length === 0) {
      setFormError('Please select at least one Serviceable Location / City.');
      return;
    }

    if (vendorForm.address.trim().length < 5) {
      setFormError('Please enter your complete Business / Studio Address.');
      return;
    }

    if (vendorForm.contactName.trim().length < 2) {
      setFormError('Please enter the Authorized Contact Person Full Name.');
      return;
    }

    if (vendorForm.designation.trim().length < 2) {
      setFormError('Please enter your Designation.');
      return;
    }

    const rawVendorDigits = vendorForm.phone.replace(/\D/g, '');
    const normalizedVendor10 =
      rawVendorDigits.length === 12 && rawVendorDigits.startsWith('91')
        ? rawVendorDigits.slice(2)
        : rawVendorDigits;
    if (!/^[6-9]\d{9}$/.test(normalizedVendor10)) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const cleanVendorEmail = vendorForm.email.trim();
    if (!EMAIL_PATTERN.test(cleanVendorEmail)) {
      setFormError('Please provide a valid Official Email ID.');
      return;
    }

    if (form.logoUrl && !isSafeMediaUrl(form.logoUrl)) {
      setFormError('Brand logo URL must be a valid https:// or uploaded image.');
      return;
    }

    const hasVendorCover =
      Boolean(form.coverImageUrl.trim()) ||
      form.mediaGallery.some((m) => m.type === 'image');
    if (!hasVendorCover) {
      setFormError('Please upload or provide a Primary Cover Photograph.');
      return;
    }
    if (form.coverImageUrl && !isSafeMediaUrl(form.coverImageUrl)) {
      setFormError('Cover photo URL must be a valid https:// or uploaded image.');
      return;
    }

    if (!form.consentAccepted) {
      setFormError(
        'Please read and agree to the Vendor Terms & Conditions to authorize your listing.'
      );
      return;
    }
    if (form.digitalSignature.trim().length < 3) {
      setFormError(
        'Please type your Full Legal Name in the Digital Signature box to execute the authorization.'
      );
      return;
    }

    const primaryCategories = deriveVendorPrimaryCategories(
      resolvedSubcategories
    );
    const numericPrice = mapVendorStartingPriceINR(
      vendorForm.priceRange,
      vendorForm.packageNote
    );

    setIsCheckingDuplicate(true);
    const guard = await runSubmissionGuard('partner-onboarding', turnstileToken);
    if (!guard.ok) {
      setIsCheckingDuplicate(false);
      setFormError(guard.error || 'Submission blocked. Please try again.');
      return;
    }
    const isDupVendor = await checkDuplicatePartner({
      businessName: vendorForm.brandName.trim(),
      city: vendorForm.serviceableCities[0] || 'Delhi NCR',
      phone: normalizedVendor10,
      email: cleanVendorEmail,
    });
    setIsCheckingDuplicate(false);
    if (isDupVendor) {
      setFormError(DUPLICATE_PARTNER_ERROR);
      return;
    }

    const nowIso = new Date().toISOString();
    const coverFallback =
      form.coverImageUrl.trim() ||
      form.mediaGallery.find((m) => m.type === 'image')?.url ||
      '/images/scenography-mandap.jpg';

    const compiledVendorDesc = `${vendorForm.brandName.trim()} (${primaryCategories.join(', ')}) based at ${vendorForm.address.trim()}. Services: ${resolvedSubcategories.join(', ')}. Cities: ${vendorForm.serviceableCities.join(', ')}. Package: ${vendorForm.priceRange}${vendorForm.packageNote.trim() ? ` (${vendorForm.packageNote.trim()})` : ''}.`;

    const created = addPartnerApplication({
      partnerType: 'vendor',
      businessName: vendorForm.brandName.trim(),
      ownerName: `${vendorForm.contactName.trim()} (${vendorForm.designation.trim()})`,
      phone: `+91 ${normalizedVendor10}`,
      email: cleanVendorEmail,
      category: primaryCategories.join(', '),
      location: vendorForm.serviceableCities[0] || 'Delhi NCR',
      startingPrice: numericPrice,
      priceUnit: vendorForm.packageNote.trim() || vendorForm.priceRange,
      guestCapacity: undefined,
      minGuests: undefined,
      maxGuests: undefined,
      subCategories: resolvedSubcategories,
      specifications: vendorForm.serviceableCities,
      themes: ['Royal Heritage'],
      description: compiledVendorDesc,
      logoUrl: form.logoUrl.trim(),
      coverImageUrl: coverFallback,
      mediaGallery: form.mediaGallery,
      verification_proof_url: verificationProofUrl || undefined,
      verification_proof_name: verificationProofName || undefined,
      vendorOnboardingDetails: {
        primaryCategories,
        subcategories: resolvedSubcategories,
        serviceable_cities: vendorForm.serviceableCities,
        address: vendorForm.address.trim(),
        priceRange: vendorForm.priceRange,
        package_note: vendorForm.packageNote.trim() || undefined,
        designation: vendorForm.designation.trim(),
        portfolioLink: vendorForm.portfolioLink.trim() || undefined,
        tc_accepted: true,
        signed_by: form.digitalSignature.trim(),
        signed_at: nowIso,
      },
      consentAccepted: true,
      digitalSignature: form.digitalSignature.trim(),
      signedAt: nowIso,
    });

    setSubmittedApp(created);
    showToast(
      `Vendor onboarding application received for "${created.businessName}". Our curation team will verify shortly.`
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
            src={FLORAL_VIDEOS.topLeft}
            className="absolute top-0 left-0 w-28 sm:w-44 lg:w-56 opacity-90"
          />
          <AmbientFloralVideo
            src={FLORAL_VIDEOS.topRight}
            className="absolute top-0 right-0 w-28 sm:w-44 lg:w-56 opacity-90"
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
      {/* Ambient Bougainvillea Corner Cascades */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-14 sm:top-16 overflow-x-clip z-10"
      >
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topLeft}
          className="absolute top-0 left-0 w-24 sm:w-40 md:w-52 lg:w-64 opacity-90"
        />
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topRight}
          className="absolute top-0 right-0 w-24 sm:w-40 md:w-52 lg:w-64 opacity-90"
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
          {partnerType === 'venue' ? (
            <VenueOnboardingPrimarySections
              venueForm={venueForm}
              setVenueForm={setVenueForm}
            />
          ) : (
            <VendorOnboardingPrimarySections
              vendorForm={vendorForm}
              setVendorForm={setVendorForm}
            />
          )}

          {/* SECTION 4 / 5: Brand Logo, Cover Image, Brochure & Portfolio Gallery */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                {partnerType === 'venue'
                  ? '05 · Brand Identity, Brochure & Portfolio Media'
                  : '04 · Brand Media & Portfolio Uploads'}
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
                maxBytes={2 * 1024 * 1024}
                optimizeOptions={{
                  maxWidth: 800,
                  maxHeight: 400,
                  quality: 0.9,
                  preserveTransparency: true,
                }}
                helperText="Max 1 file · up to 2 MB (PNG, SVG, WebP). Optional."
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
                maxBytes={5 * 1024 * 1024}
                helperText="Max 1 file · up to 5 MB (JPG, PNG, WebP). Required for directory card."
              />
            </div>

            {partnerType === 'venue' && (
              <VenueBrochureUploadField
                brochurePdfUrl={venueForm.brochurePdfUrl}
                brochureFileName={venueForm.brochureFileName}
                onChange={(url, fileName) =>
                  setVenueForm((p) => ({
                    ...p,
                    brochurePdfUrl: url,
                    brochureFileName: fileName,
                  }))
                }
              />
            )}

            <MediaGalleryManager
              label="Portfolio Photos & Walkthrough Videos (Max 5 Photos · Max 2 Videos)"
              items={form.mediaGallery}
              onChange={(next) => setForm((p) => ({ ...p, mediaGallery: next }))}
              fallbackPoster={
                form.coverImageUrl ||
                (partnerType === 'venue'
                  ? '/images/hero-destination-palace.jpg'
                  : '/images/scenography-mandap.jpg')
              }
              onNotify={showToast}
              maxPhotos={5}
              maxPhotoBytes={5 * 1024 * 1024}
              maxVideos={2}
              maxVideoBytes={100 * 1024 * 1024}
            />
            <p className="text-[11px] text-[#5C4F47]">
              Upload limits: Portfolio Photos (max 5 photos, up to 5 MB each) ·
              Walkthrough Videos (max 2 videos, up to 100 MB each in MP4, WebM,
              or MOV).
            </p>

            <VerificationProofUploadField
              proofUrl={verificationProofUrl}
              proofName={verificationProofName}
              onChange={(url, name) => {
                setVerificationProofUrl(url);
                setVerificationProofName(name);
              }}
            />
          </div>

          {/* SECTION 5 / 6: Brand Authorization Consent & Typed Digital Signature */}
          <div className="p-6 sm:p-8 lg:p-10 space-y-6 bg-[#F3EBE0]/45">
            {partnerType === 'venue' ? (
              <VenueOnboardingConsentBox
                consentAccepted={form.consentAccepted}
                onConsentChange={(checked) =>
                  setForm((p) => ({ ...p, consentAccepted: checked }))
                }
                digitalSignature={form.digitalSignature}
                onSignatureChange={(value) =>
                  setForm((p) => ({ ...p, digitalSignature: value }))
                }
                propertyName={venueForm.propertyName}
              />
            ) : (
              <VendorOnboardingConsentBox
                consentAccepted={form.consentAccepted}
                onConsentChange={(checked) =>
                  setForm((p) => ({ ...p, consentAccepted: checked }))
                }
                digitalSignature={form.digitalSignature}
                onSignatureChange={(value) =>
                  setForm((p) => ({ ...p, digitalSignature: value }))
                }
                brandName={vendorForm.brandName}
              />
            )}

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
              <TurnstileWidget onToken={setTurnstileToken} />
              <p className="text-xs text-[#5C4F47]">
                All partner submissions are logged securely for concierge
                verification before public listing.
              </p>

              <MagneticButton
                type="submit"
                disabled={
                  isCheckingDuplicate ||
                  !form.consentAccepted ||
                  form.digitalSignature.trim().length < 3
                }
                className="group w-full sm:w-auto px-8 py-4 bg-[#9E1B24] hover:bg-[#82151D] disabled:opacity-50 disabled:cursor-not-allowed text-[#FFFDF9] text-sm font-medium tracking-wide inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap rounded-xl"
              >
                <span>
                  {isCheckingDuplicate
                    ? 'Verifying Submission...'
                    : 'Submit Partner Application'}
                </span>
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
