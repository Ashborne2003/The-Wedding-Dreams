import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  BrandSettings,
  CatalogCategory,
  CatalogCategoryType,
  CelebrationTheme,
  ClientTestimonial,
  CRMLead,
  JOB_APPLICATION_STATUSES,
  JobApplication,
  JobApplicationStatus,
  JobOpening,
  LeadBudgetAllocationItem,
  LeadNote,
  LeadQuizResponses,
  LeadSource,
  LeadStatus,
  LocationName,
  MediaGalleryItem,
  PartnerApplication,
  PartnerApplicationStatus,
  VendorOnboardingDetails,
  VenueOnboardingDetails,
  PartnerType,
  RealWedding,
  SiteContent,
  slugifyCategoryName,
  TWDStoreData,
  Vendor,
  VendorCategory,
  Venue,
  VenueCategory,
} from '@/lib/twd-types';

type AnyRow = Record<string, unknown>;

export const SITE_SETTINGS_KEY = 'main';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Generates a standards-compliant RFC 4122 v4 UUID for client-side records.
 */
export function generateUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function fnv1a32(input: string, seed: number): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Ensures any legacy non-UUID local/seed identifier maps deterministically
 * to a valid RFC 4122 UUID so PostgreSQL `uuid` columns never reject writes
 * and repeated seeds remain idempotent.
 */
export function ensureUuid(namespace: string, rawId: string): string {
  const trimmed = (rawId ?? '').trim();
  if (isUuid(trimmed)) return trimmed.toLowerCase();
  const base = `${namespace}:${trimmed || 'default'}`;
  const h1 = fnv1a32(base, 0x811c9dc5);
  const h2 = fnv1a32(`a:${base}`, 0x9e3779b1);
  const h3 = fnv1a32(`b:${base}`, 0x85ebca6b);
  const h4 = fnv1a32(`c:${base}`, 0xc2b2ae35);

  const p1 = h1.toString(16).padStart(8, '0');
  const p2 = ((h2 >>> 16) & 0xffff).toString(16).padStart(4, '0');
  const p3 = (0x4000 | (h2 & 0x0fff)).toString(16).padStart(4, '0');
  const p4 = (0x8000 | ((h3 >>> 16) & 0x3fff)).toString(16).padStart(4, '0');
  const p5 =
    (h3 & 0xffff).toString(16).padStart(4, '0') +
    h4.toString(16).padStart(8, '0');

  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

export interface CloudWriteResult {
  ok: boolean;
  id?: string;
  error?: string;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const cleaned = value.replace(/[^0-9.-]+/g, '');
    if (cleaned !== '') {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
}

function asBool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item): item is string => typeof item === 'string');
}

function asMediaGallery(value: unknown): MediaGalleryItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value as MediaGalleryItem[];
}

function hydrateMediaGallery(
  row: AnyRow,
  mediaObj: AnyRow | null
): MediaGalleryItem[] | undefined {
  const base = Array.isArray(row.media)
    ? asMediaGallery(row.media)
    : asMediaGallery(
        mediaObj?.gallery ?? row.media_gallery ?? row.mediaGallery
      );
  const explicitVideo = asString(
    mediaObj?.videoUrl ??
      mediaObj?.video_url ??
      row.video_url ??
      row.videoUrl
  ).trim();

  if (!explicitVideo) return base;
  const items = base ? [...base] : [];
  if (!items.some((item) => item?.url?.trim() === explicitVideo)) {
    items.unshift({
      id: 'supabase-primary-video',
      type: 'video',
      url: explicitVideo,
      caption: 'Highlight Film',
    });
  }
  return items;
}

function asRecord(value: unknown): AnyRow | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as AnyRow;
  }
  return null;
}

function parseGuestRangeFromCapacity(
  capacityText: string
): { min: number; max: number } {
  const nums = capacityText.match(/\d+/g);
  if (!nums || nums.length === 0) return { min: 100, max: 600 };
  const first = Number(nums[0]);
  const second = nums.length > 1 ? Number(nums[1]) : first;
  const min = Number.isFinite(first) ? first : 100;
  const max = Number.isFinite(second) ? Math.max(min, second) : Math.max(min, 600);
  return { min, max };
}

function parseLeadNotes(value: unknown): LeadNote[] {
  if (Array.isArray(value)) {
    return value as LeadNote[];
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed as LeadNote[];
    } catch {
      return [
        {
          id: generateUuid(),
          text: value.trim(),
          createdAt: new Date().toISOString(),
        },
      ];
    }
  }
  return [];
}

/**
 * Inserts a row letting Supabase auto-generate the `id` UUID via `DEFAULT gen_random_uuid()`.
 * Attempts `.select('id').maybeSingle()` to capture the DB UUID; if an anonymous RLS policy
 * permits INSERT without SELECT, falls back cleanly to a plain `.insert(row)`.
 */
async function insertAutoIdRow(
  table: string,
  row: AnyRow
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { data, error } = await supabase
    .from(table)
    .insert(row)
    .select('id')
    .maybeSingle();

  if (!error) {
    const generatedId =
      data && typeof (data as AnyRow).id === 'string'
        ? ((data as AnyRow).id as string)
        : undefined;
    return { ok: true, id: generatedId };
  }

  const lower = (error.message || '').toLowerCase();
  if (
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    error.code === '42501'
  ) {
    const retry = await supabase.from(table).insert(row);
    if (!retry.error) {
      return { ok: true };
    }
    return { ok: false, error: retry.error.message };
  }

  return { ok: false, error: error.message };
}

// ---------------- EXACT SCHEMA ROW MAPPERS ----------------

// 1. venues: id, name, category, location, guest_capacity, starting_price, rating,
//    featured, description, amenities (jsonb), media (jsonb), image_url, image_focus, created_at
export function venueToRow(
  v: Venue,
  options?: { includeId?: boolean }
): AnyRow {
  const primaryVideo = (v.mediaGallery ?? []).find((m) => m.type === 'video');
  const row: AnyRow = {
    name: v.name,
    category: v.category,
    location: v.location,
    guest_capacity: v.guestCapacity,
    starting_price: v.startingPrice,
    rating: v.rating,
    featured: v.featured,
    description: v.description,
    amenities: v.amenities ?? [],
    media: {
      gallery: v.mediaGallery ?? [],
      videoUrl: primaryVideo?.url ?? null,
      minGuests: v.minGuests,
      maxGuests: v.maxGuests,
      themes: v.themes ?? [],
      isPublished: v.isPublished ?? true,
      brochurePdfUrl: v.brochurePdfUrl ?? null,
    },
    image_url: v.imageUrl,
    image_focus: v.imageFocus ?? null,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('venue', v.id);
  }
  return row;
}

export function rowToVenue(row: AnyRow): Venue {
  const guestCapacity = asString(
    row.guest_capacity ?? row.guestCapacity,
    '300–700 Guests'
  );
  const parsedRange = parseGuestRangeFromCapacity(guestCapacity);
  const mediaObj = asRecord(row.media);
  const mediaGallery = hydrateMediaGallery(row, mediaObj);
  const hasGalleryMedia = Boolean(mediaGallery && mediaGallery.length > 0);

  const rawMin = mediaObj?.minGuests ?? row.min_guests ?? row.minGuests;
  const rawMax = mediaObj?.maxGuests ?? row.max_guests ?? row.maxGuests;
  const rawThemes = mediaObj?.themes ?? row.themes;
  const rawImageUrl = asString(row.image_url ?? row.imageUrl).trim();

  return {
    id: asString(row.id),
    name: asString(row.name),
    category: asString(row.category) as VenueCategory,
    location: asString(row.location) as LocationName,
    guestCapacity,
    minGuests:
      rawMin !== undefined && rawMin !== null
        ? asNumber(rawMin, parsedRange.min)
        : parsedRange.min,
    maxGuests:
      rawMax !== undefined && rawMax !== null
        ? asNumber(rawMax, parsedRange.max)
        : parsedRange.max,
    startingPrice: asNumber(row.starting_price ?? row.startingPrice, 25),
    rating: asNumber(row.rating, 4.8),
    featured: asBool(row.featured, false),
    isPublished: mediaObj?.isPublished !== false,
    themes: asStringArray(rawThemes, ['Royal Heritage']) as CelebrationTheme[],
    description: asString(row.description),
    amenities: asStringArray(row.amenities),
    imageUrl:
      rawImageUrl || (hasGalleryMedia ? '' : '/images/hero-destination-palace.jpg'),
    imageFocus: asString(row.image_focus ?? row.imageFocus) || undefined,
    brochurePdfUrl: asString(mediaObj?.brochurePdfUrl) || undefined,
    mediaGallery,
  };
}

// 2. vendors: id, name, category, sub_categories (jsonb), location, starting_price,
//    rating, featured, description, media (jsonb), image_url, image_focus, created_at
export function vendorToRow(
  v: Vendor,
  options?: { includeId?: boolean }
): AnyRow {
  const primaryVideo = (v.mediaGallery ?? []).find((m) => m.type === 'video');
  const row: AnyRow = {
    name: v.name,
    category: v.category,
    sub_categories: v.subCategories ?? [],
    location: v.location,
    starting_price: v.startingPrice,
    rating: v.rating,
    featured: v.featured,
    description: v.description,
    media: {
      gallery: v.mediaGallery ?? [],
      videoUrl: primaryVideo?.url ?? null,
      priceUnit: v.priceUnit,
      experienceYears: v.experienceYears,
      specialties: v.specialties ?? [],
      portfolioHighlights: v.portfolioHighlights ?? [],
      isPublished: v.isPublished ?? true,
    },
    image_url: v.imageUrl,
    image_focus: null,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('vendor', v.id);
  }
  return row;
}

export function rowToVendor(row: AnyRow): Vendor {
  const mediaObj = asRecord(row.media);
  const mediaGallery = hydrateMediaGallery(row, mediaObj);
  const hasGalleryMedia = Boolean(mediaGallery && mediaGallery.length > 0);
  const rawImageUrl = asString(row.image_url ?? row.imageUrl).trim();

  return {
    id: asString(row.id),
    name: asString(row.name),
    category: asString(row.category) as VendorCategory,
    subCategories: asStringArray(row.sub_categories ?? row.subCategories),
    location: asString(row.location) as LocationName,
    startingPrice: asNumber(row.starting_price ?? row.startingPrice, 150000),
    priceUnit: asString(
      mediaObj?.priceUnit ?? row.price_unit ?? row.priceUnit,
      'Per Event'
    ),
    rating: asNumber(row.rating, 4.8),
    experienceYears: asNumber(
      mediaObj?.experienceYears ?? row.experience_years ?? row.experienceYears,
      8
    ),
    featured: asBool(row.featured, false),
    isPublished: mediaObj?.isPublished !== false,
    description: asString(row.description),
    specialties: asStringArray(mediaObj?.specialties ?? row.specialties),
    portfolioHighlights: asStringArray(
      mediaObj?.portfolioHighlights ??
        row.portfolio_highlights ??
        row.portfolioHighlights
    ),
    imageUrl:
      rawImageUrl || (hasGalleryMedia ? '' : '/images/scenography-mandap.jpg'),
    mediaGallery,
  };
}

// 3. real_weddings: id, couple_name, location, theme, summary, cover_image,
//    media (jsonb), image_url, image_focus, created_at
export function realWeddingToRow(
  rw: RealWedding,
  options?: { includeId?: boolean }
): AnyRow {
  const primaryVideo = (rw.mediaGallery ?? []).find((m) => m.type === 'video');
  const row: AnyRow = {
    couple_name: rw.couple,
    location: rw.location,
    theme: rw.theme,
    summary: rw.summary,
    cover_image: rw.coverImage,
    media: {
      title: rw.title,
      venueName: rw.venueName,
      guestCount: rw.guestCount,
      season: rw.season,
      investmentTier: rw.investmentTier,
      story: rw.story ?? [],
      highlights: rw.highlights ?? [],
      galleryImages: rw.galleryImages ?? [],
      gallery: rw.mediaGallery ?? [],
      videoUrl: primaryVideo?.url ?? null,
    },
    image_url: rw.coverImage,
    image_focus: null,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('real_wedding', rw.id);
  }
  return row;
}

export function rowToRealWedding(row: AnyRow): RealWedding {
  const mediaObj = asRecord(row.media);
  const mediaGallery = hydrateMediaGallery(row, mediaObj);
  const hasGalleryMedia = Boolean(mediaGallery && mediaGallery.length > 0);
  const couple = asString(row.couple_name ?? row.couple);
  const rawCoverImage = asString(
    row.cover_image ?? row.image_url ?? row.coverImage
  ).trim();
  const coverImage =
    rawCoverImage ||
    (hasGalleryMedia ? '' : '/images/hero-destination-palace.jpg');

  return {
    id: asString(row.id),
    couple,
    title: asString(mediaObj?.title ?? row.title, couple),
    location: asString(row.location) as LocationName,
    venueName: asString(
      mediaObj?.venueName ?? row.venue_name ?? row.venueName
    ),
    guestCount: asString(
      mediaObj?.guestCount ?? row.guest_count ?? row.guestCount
    ),
    theme: asString(row.theme, 'Royal Heritage') as CelebrationTheme,
    season: asString(mediaObj?.season ?? row.season),
    investmentTier: asString(
      mediaObj?.investmentTier ?? row.investment_tier ?? row.investmentTier
    ),
    summary: asString(row.summary),
    story: asStringArray(mediaObj?.story ?? row.story),
    highlights: asStringArray(mediaObj?.highlights ?? row.highlights),
    coverImage,
    galleryImages: asStringArray(
      mediaObj?.galleryImages ?? row.gallery_images ?? row.galleryImages
    ),
    mediaGallery,
  };
}

// 4. testimonials: id, couple_name, wedding_location, wedding_type, rating, quote, photo_url, created_at
export function testimonialToRow(
  t: ClientTestimonial,
  options?: { includeId?: boolean }
): AnyRow {
  const row: AnyRow = {
    couple_name: t.coupleName,
    wedding_location: t.weddingLocation,
    wedding_type: t.weddingType,
    rating: t.rating,
    quote: t.quote,
    photo_url: t.photoUrl,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('testimonial', t.id);
  }
  return row;
}

export function rowToTestimonial(row: AnyRow): ClientTestimonial {
  return {
    id: asString(row.id),
    coupleName: asString(row.couple_name ?? row.coupleName),
    weddingLocation: asString(row.wedding_location ?? row.weddingLocation),
    weddingType: asString(row.wedding_type ?? row.weddingType),
    rating: asNumber(row.rating, 5),
    quote: asString(row.quote),
    photoUrl: asString(
      row.photo_url ?? row.photoUrl,
      '/images/testimonial-couple-royal.jpg'
    ),
  };
}

// 5. crm_leads: id, couple_name, email, phone, event_date, location, guest_count, theme,
//    budget_range, source, interested_in, message, extra_data (jsonb), notes (jsonb), status, created_at
export function leadToRow(
  lead: CRMLead,
  options?: { includeId?: boolean }
): AnyRow {
  const extraData: AnyRow = {};
  if (
    typeof lead.estimatedValueLakhs === 'number' &&
    Number.isFinite(lead.estimatedValueLakhs)
  ) {
    extraData.estimatedValueLakhs = lead.estimatedValueLakhs;
  }
  if (lead.assignedTo) {
    extraData.assignedTo = lead.assignedTo;
  }
  if (lead.nextFollowUpDate) {
    extraData.nextFollowUpDate = lead.nextFollowUpDate;
  }
  if (lead.budgetBreakdown && lead.budgetBreakdown.length > 0) {
    extraData.budgetBreakdown = lead.budgetBreakdown;
  }
  if (lead.quizResponses) {
    extraData.quizResponses = lead.quizResponses;
  }

  const row: AnyRow = {
    couple_name: lead.coupleName || 'Unnamed Inquiry',
    email: lead.email || '',
    phone: lead.phone || '',
    event_date: lead.eventDate || '',
    location: lead.location || '',
    guest_count: lead.guestCount || '',
    theme: lead.theme || '',
    budget_range: lead.budgetRange || '',
    source: lead.source || 'Contact',
    interested_in: lead.interestedIn || '',
    message: lead.message || '',
    extra_data: extraData,
    notes: lead.notes ?? [],
    status: lead.status || 'New Lead',
  };

  if (options?.includeId) {
    row.id = ensureUuid('crm_lead', lead.id);
  }

  return row;
}

export function rowToLead(row: AnyRow): CRMLead {
  const extraData = asRecord(row.extra_data ?? row.extraData) ?? {};
  const estVal =
    extraData.estimatedValueLakhs ??
    row.estimated_value_lakhs ??
    row.estimatedValueLakhs;
  const assignedToRaw =
    row.assigned_to ?? extraData.assignedTo ?? row.assignedTo;
  const followUpRaw =
    row.next_follow_up ??
    extraData.nextFollowUpDate ??
    row.next_follow_up_date ??
    row.nextFollowUpDate;
  const budgetBreakdownRaw =
    extraData.budgetBreakdown ??
    row.budget_breakdown ??
    row.budgetBreakdown;
  const quizResponsesRaw =
    extraData.quizResponses ?? row.quiz_responses ?? row.quizResponses;

  return {
    id: asString(row.id),
    coupleName: asString(row.couple_name ?? row.coupleName, 'Unnamed Inquiry'),
    email: asString(row.email),
    phone: asString(row.phone),
    eventDate: asString(row.event_date ?? row.eventDate, 'Flexible Dates'),
    location: asString(row.location, 'Delhi NCR'),
    guestCount: asString(row.guest_count ?? row.guestCount, '300–700'),
    theme: asString(row.theme, 'Royal Heritage'),
    budgetRange: asString(row.budget_range ?? row.budgetRange, '₹75L – ₹1.5 Cr'),
    estimatedValueLakhs:
      estVal !== null && estVal !== undefined ? asNumber(estVal) : undefined,
    interestedIn: asString(
      row.interested_in ?? row.interestedIn,
      'Complete Wedding Planning'
    ),
    source: asString(row.source, 'Contact') as LeadSource,
    message: asString(row.message),
    status: asString(row.status, 'New Lead') as LeadStatus,
    createdAt: asString(
      row.created_at ?? row.createdAt,
      new Date().toISOString()
    ),
    assignedTo: asString(assignedToRaw, 'Unassigned') || 'Unassigned',
    nextFollowUpDate: asString(followUpRaw).slice(0, 10) || undefined,
    notes: parseLeadNotes(row.notes),
    budgetBreakdown: Array.isArray(budgetBreakdownRaw)
      ? (budgetBreakdownRaw as LeadBudgetAllocationItem[])
      : undefined,
    quizResponses:
      quizResponsesRaw && typeof quizResponsesRaw === 'object'
        ? (quizResponsesRaw as LeadQuizResponses)
        : undefined,
  };
}

// 7. partner_applications: id, partner_type, business_name, owner_name, email, phone,
//    category, location, starting_price, guest_capacity, description, specifications (jsonb),
//    logo_url, media (jsonb), consent_accepted, digital_signature, signed_at, status, admin_notes, created_at
export function partnerApplicationToRow(
  app: PartnerApplication,
  options?: { includeId?: boolean }
): AnyRow {
  const row: AnyRow = {
    partner_type: app.partnerType,
    business_name: app.businessName,
    owner_name: app.ownerName,
    email: app.email,
    phone: app.phone,
    category: app.category,
    location: app.location,
    starting_price: app.startingPrice,
    guest_capacity: app.guestCapacity ?? null,
    description: app.description,
    specifications: app.specifications ?? [],
    logo_url: app.logoUrl,
    media: {
      coverImageUrl: app.coverImageUrl,
      gallery: app.mediaGallery ?? [],
      priceUnit: app.priceUnit ?? null,
      minGuests: app.minGuests ?? null,
      maxGuests: app.maxGuests ?? null,
      subCategories: app.subCategories ?? [],
      themes: app.themes ?? [],
      venueOnboardingDetails: app.venueOnboardingDetails ?? null,
      vendorOnboardingDetails: app.vendorOnboardingDetails ?? null,
      verification_proof_url: app.verification_proof_url ?? null,
      verification_proof_name: app.verification_proof_name ?? null,
      publishedListingId: app.publishedListingId ?? null,
      reviewedAt: app.reviewedAt ?? null,
    },
    consent_accepted: app.consentAccepted,
    digital_signature: app.digitalSignature,
    signed_at: app.signedAt,
    status: app.status,
    admin_notes: app.adminNote ?? null,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('partner_application', app.id);
  }
  return row;
}

export function rowToPartnerApplication(row: AnyRow): PartnerApplication {
  const rawType = asString(row.partner_type ?? row.partnerType, 'venue');
  const partnerType: PartnerType = rawType === 'vendor' ? 'vendor' : 'venue';
  const rawStatus = asString(row.status, 'Pending Review');
  const status: PartnerApplicationStatus =
    rawStatus === 'Approved' || rawStatus === 'Rejected'
      ? rawStatus
      : 'Pending Review';

  const mediaObj = asRecord(row.media);
  const mediaGallery = Array.isArray(row.media)
    ? asMediaGallery(row.media) ?? []
    : asMediaGallery(
        mediaObj?.gallery ?? row.media_gallery ?? row.mediaGallery
      ) ?? [];

  const minG = mediaObj?.minGuests ?? row.min_guests ?? row.minGuests;
  const maxG = mediaObj?.maxGuests ?? row.max_guests ?? row.maxGuests;

  const rawVenueDetails = asRecord(mediaObj?.venueOnboardingDetails);
  const venueOnboardingDetails = rawVenueDetails
    ? (rawVenueDetails as unknown as VenueOnboardingDetails)
    : undefined;
  const rawVendorDetails = asRecord(mediaObj?.vendorOnboardingDetails);
  const vendorOnboardingDetails = rawVendorDetails
    ? (rawVendorDetails as unknown as VendorOnboardingDetails)
    : undefined;

  return {
    id: asString(row.id),
    partnerType,
    businessName: asString(row.business_name ?? row.businessName),
    ownerName: asString(row.owner_name ?? row.ownerName),
    phone: asString(row.phone),
    email: asString(row.email),
    category: asString(row.category),
    location: asString(row.location, 'Delhi NCR') as LocationName,
    startingPrice: asNumber(row.starting_price ?? row.startingPrice, 0),
    priceUnit:
      asString(mediaObj?.priceUnit ?? row.price_unit ?? row.priceUnit) ||
      undefined,
    guestCapacity:
      asString(row.guest_capacity ?? row.guestCapacity) || undefined,
    minGuests: minG !== null && minG !== undefined ? asNumber(minG) : undefined,
    maxGuests: maxG !== null && maxG !== undefined ? asNumber(maxG) : undefined,
    subCategories: asStringArray(
      mediaObj?.subCategories ?? row.sub_categories ?? row.subCategories
    ),
    specifications: asStringArray(row.specifications),
    themes: asStringArray(mediaObj?.themes ?? row.themes) as CelebrationTheme[],
    description: asString(row.description),
    logoUrl: asString(row.logo_url ?? row.logoUrl),
    coverImageUrl: asString(
      mediaObj?.coverImageUrl ?? row.cover_image_url ?? row.coverImageUrl
    ),
    mediaGallery,
    venueOnboardingDetails,
    vendorOnboardingDetails,
    verification_proof_url:
      asString(mediaObj?.verification_proof_url) || undefined,
    verification_proof_name:
      asString(mediaObj?.verification_proof_name) || undefined,
    consentAccepted: asBool(row.consent_accepted ?? row.consentAccepted, true),
    digitalSignature: asString(row.digital_signature ?? row.digitalSignature),
    signedAt: asString(
      row.signed_at ?? row.signedAt,
      new Date().toISOString()
    ),
    status,
    adminNote:
      asString(row.admin_notes ?? row.admin_note ?? row.adminNote) || undefined,
    publishedListingId:
      asString(
        mediaObj?.publishedListingId ??
          row.published_listing_id ??
          row.publishedListingId
      ) || undefined,
    createdAt: asString(
      row.created_at ?? row.createdAt,
      new Date().toISOString()
    ),
    reviewedAt:
      asString(mediaObj?.reviewedAt ?? row.reviewed_at ?? row.reviewedAt) ||
      undefined,
  };
}

// 8. job_openings: id, title, department, location, employment_type, experience,
//    description, responsibilities (jsonb), is_active, created_at
export function jobOpeningToRow(
  job: JobOpening,
  options?: { includeId?: boolean }
): AnyRow {
  const row: AnyRow = {
    title: job.title,
    department: job.department,
    location: job.location,
    employment_type: job.employmentType,
    experience: job.experience,
    description: job.description,
    responsibilities: job.responsibilities ?? [],
    is_active: job.isActive,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('job_opening', job.id);
  }
  return row;
}

export function rowToJobOpening(row: AnyRow): JobOpening {
  return {
    id: asString(row.id),
    title: asString(row.title),
    department: asString(row.department, 'Wedding Planning & Production'),
    location: asString(row.location, 'New Delhi'),
    employmentType: asString(
      row.employment_type ?? row.employmentType,
      'Full-Time'
    ),
    experience: asString(row.experience, '2 – 5 Years'),
    description: asString(row.description),
    responsibilities: asStringArray(row.responsibilities),
    isActive: asBool(row.is_active ?? row.isActive, true),
    createdAt: asString(
      row.created_at ?? row.createdAt,
      new Date().toISOString()
    ),
  };
}

// 9. job_applications: id, job_id, job_title, applicant_name, email, phone,
//    portfolio_url, cover_note, resume_url, resume_filename, status, hr_notes, created_at
export function jobApplicationToRow(
  app: JobApplication,
  options?: { includeId?: boolean }
): AnyRow {
  const row: AnyRow = {
    job_id: app.jobId ? ensureUuid('job_opening', app.jobId) : null,
    job_title: app.jobTitle,
    applicant_name: app.fullName,
    email: app.email,
    phone: app.phone,
    portfolio_url: app.portfolioUrl ?? null,
    cover_note: app.coverNote,
    resume_url: app.resumeUrl,
    resume_filename: app.resumeFileName,
    status: app.status,
    hr_notes: app.hrNotes ?? null,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('job_application', app.id);
  }
  return row;
}

export function rowToJobApplication(row: AnyRow): JobApplication {
  const rawStatus = asString(row.status, 'New');
  const status: JobApplicationStatus = (
    JOB_APPLICATION_STATUSES as readonly string[]
  ).includes(rawStatus)
    ? (rawStatus as JobApplicationStatus)
    : 'New';

  return {
    id: asString(row.id),
    jobId: asString(row.job_id ?? row.jobId),
    jobTitle: asString(row.job_title ?? row.jobTitle, 'General Application'),
    fullName: asString(
      row.applicant_name ?? row.full_name ?? row.fullName,
      'Applicant'
    ),
    email: asString(row.email),
    phone: asString(row.phone),
    portfolioUrl:
      asString(row.portfolio_url ?? row.portfolioUrl) || undefined,
    coverNote: asString(row.cover_note ?? row.coverNote),
    resumeUrl: asString(row.resume_url ?? row.resumeUrl),
    resumeFileName: asString(
      row.resume_filename ?? row.resume_file_name ?? row.resumeFileName,
      'resume.pdf'
    ),
    status,
    hrNotes: asString(row.hr_notes ?? row.hrNotes) || undefined,
    createdAt: asString(
      row.created_at ?? row.createdAt,
      new Date().toISOString()
    ),
  };
}

// ---------------- FETCH & SEED OPERATIONS ----------------

export interface SupabaseSyncResult {
  connected: boolean;
  isEmpty: boolean;
  counts: {
    venues: number;
    vendors: number;
    realWeddings: number;
    testimonials: number;
    leads: number;
    partnerApplications: number;
    jobOpenings: number;
    jobApplications: number;
    siteSettings: number;
  };
  partialData: Partial<TWDStoreData>;
  error?: string;
}

let inFlightPublicFetch: Promise<SupabaseSyncResult> | null = null;
let cachedPublicFetch: {
  result: SupabaseSyncResult;
  fetchedAt: number;
} | null = null;
const PUBLIC_FETCH_CACHE_TTL_MS = 30_000;

export async function fetchAllFromSupabase(options?: {
  includeLeads?: boolean;
  forceRefresh?: boolean;
}): Promise<SupabaseSyncResult> {
  const includeLeads = Boolean(options?.includeLeads);
  const forceRefresh = Boolean(options?.forceRefresh);

  if (!includeLeads && !forceRefresh) {
    if (
      cachedPublicFetch &&
      Date.now() - cachedPublicFetch.fetchedAt < PUBLIC_FETCH_CACHE_TTL_MS
    ) {
      return cachedPublicFetch.result;
    }
    if (inFlightPublicFetch) {
      return inFlightPublicFetch;
    }
  }

  const emptyCounts = {
    venues: 0,
    vendors: 0,
    realWeddings: 0,
    testimonials: 0,
    leads: 0,
    partnerApplications: 0,
    jobOpenings: 0,
    jobApplications: 0,
    siteSettings: 0,
  };

  const client = supabase;
  if (!isSupabaseConfigured || !client) {
    return {
      connected: false,
      isEmpty: true,
      counts: emptyCounts,
      partialData: {},
    };
  }

  const runFetch = async (): Promise<SupabaseSyncResult> => {
  try {
    const [
      venuesRes,
      vendorsRes,
      realWeddingsRes,
      testimonialsRes,
      settingsRes,
      leadsRes,
      partnersRes,
      jobOpeningsRes,
      jobApplicationsRes,
      catalogCategoriesRes,
    ] = await Promise.all([
      client
        .from('venues')
        .select(
          'id, name, category, location, guest_capacity, starting_price, rating, featured, description, amenities, media, image_url, image_focus'
        ),
      client
        .from('vendors')
        .select(
          'id, name, category, sub_categories, location, starting_price, rating, featured, description, media, image_url'
        ),
      client
        .from('real_weddings')
        .select(
          'id, couple_name, location, theme, summary, cover_image, media, image_url'
        ),
      client
        .from('testimonials')
        .select(
          'id, couple_name, wedding_location, wedding_type, rating, quote, photo_url'
        ),
      client
        .from('site_settings')
        .select('key, value, updated_at')
        .in('key', [SITE_SETTINGS_KEY, 'brand', 'site_content', 'siteContent']),
      options?.includeLeads
        ? client
            .from('crm_leads')
            .select('*')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: null, error: null }),
      options?.includeLeads
        ? client
            .from('partner_applications')
            .select('*')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: null, error: null }),
      client
        .from('job_openings')
        .select(
          'id, title, department, location, employment_type, experience, description, responsibilities, is_active, created_at'
        )
        .order('created_at', { ascending: false }),
      options?.includeLeads
        ? client
            .from('job_applications')
            .select('*')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: null, error: null }),
      client
        .from('catalog_categories')
        .select('id, type, name, slug, display_order, is_active, created_at')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true }),
    ]);

    const firstError =
      venuesRes.error ||
      vendorsRes.error ||
      realWeddingsRes.error ||
      testimonialsRes.error ||
      settingsRes.error ||
      (options?.includeLeads ? leadsRes.error : null);

    if (firstError) {
      return {
        connected: false,
        isEmpty: false,
        counts: emptyCounts,
        partialData: {},
        error: firstError.message,
      };
    }

    const venues = Array.isArray(venuesRes.data)
      ? venuesRes.data.map((r) => rowToVenue(r as AnyRow))
      : [];
    const vendors = Array.isArray(vendorsRes.data)
      ? vendorsRes.data.map((r) => rowToVendor(r as AnyRow))
      : [];
    const realWeddings = Array.isArray(realWeddingsRes.data)
      ? realWeddingsRes.data.map((r) => rowToRealWedding(r as AnyRow))
      : [];
    const testimonials = Array.isArray(testimonialsRes.data)
      ? testimonialsRes.data.map((r) => rowToTestimonial(r as AnyRow))
      : [];
    const leads =
      options?.includeLeads && Array.isArray(leadsRes.data)
        ? leadsRes.data.map((r) => rowToLead(r as AnyRow))
        : [];
    const partnerApplications =
      options?.includeLeads &&
      !partnersRes.error &&
      Array.isArray(partnersRes.data)
        ? partnersRes.data.map((r) => rowToPartnerApplication(r as AnyRow))
        : [];
    const jobOpenings =
      !jobOpeningsRes.error && Array.isArray(jobOpeningsRes.data)
        ? jobOpeningsRes.data.map((r) => rowToJobOpening(r as AnyRow))
        : [];
    const jobApplications =
      options?.includeLeads &&
      !jobApplicationsRes.error &&
      Array.isArray(jobApplicationsRes.data)
        ? jobApplicationsRes.data.map((r) => rowToJobApplication(r as AnyRow))
        : [];
    const catalogCategories =
      !catalogCategoriesRes.error && Array.isArray(catalogCategoriesRes.data)
        ? catalogCategoriesRes.data.map((r) => rowToCatalogCategory(r as AnyRow))
        : [];

    const settingsRows = Array.isArray(settingsRes.data)
      ? (settingsRes.data as AnyRow[])
      : [];

    const partialData: Partial<TWDStoreData> = {};
    if (venues.length > 0) partialData.venues = venues;
    if (vendors.length > 0) partialData.vendors = vendors;
    if (realWeddings.length > 0) partialData.realWeddings = realWeddings;
    if (testimonials.length > 0) partialData.testimonials = testimonials;
    if (options?.includeLeads && leads.length > 0) partialData.leads = leads;
    if (options?.includeLeads && partnerApplications.length > 0) {
      partialData.partnerApplications = partnerApplications;
    }
    if (jobOpenings.length > 0) partialData.jobOpenings = jobOpenings;
    if (options?.includeLeads && jobApplications.length > 0) {
      partialData.jobApplications = jobApplications;
    }
    if (catalogCategories.length > 0) {
      partialData.catalogCategories = catalogCategories;
    }

    // Parse key/value rows from site_settings
    for (const row of settingsRows) {
      const key = asString(row.key);
      const val = asRecord(row.value);
      if (!val) continue;

      if (key === SITE_SETTINGS_KEY) {
        const brandVal = asRecord(val.brand);
        const contentVal = asRecord(val.siteContent ?? val.site_content);
        if (brandVal) partialData.brand = brandVal as unknown as BrandSettings;
        if (contentVal) {
          partialData.siteContent = contentVal as unknown as SiteContent;
        }
      } else if (key === 'brand') {
        partialData.brand = val as unknown as BrandSettings;
      } else if (key === 'site_content' || key === 'siteContent') {
        partialData.siteContent = val as unknown as SiteContent;
      }
    }

    const counts = {
      venues: venues.length,
      vendors: vendors.length,
      realWeddings: realWeddings.length,
      testimonials: testimonials.length,
      leads: leads.length,
      partnerApplications: partnerApplications.length,
      jobOpenings: jobOpenings.length,
      jobApplications: jobApplications.length,
      siteSettings: settingsRows.length,
    };

    const isEmpty =
      counts.venues === 0 &&
      counts.vendors === 0 &&
      counts.realWeddings === 0 &&
      counts.testimonials === 0 &&
      counts.siteSettings === 0;

    const result: SupabaseSyncResult = {
      connected: true,
      isEmpty,
      counts,
      partialData,
    };
    if (!includeLeads) {
      cachedPublicFetch = { result, fetchedAt: Date.now() };
    }
    return result;
  } catch (err) {
    return {
      connected: false,
      isEmpty: false,
      counts: emptyCounts,
      partialData: {},
      error:
        err instanceof Error
          ? err.message
          : 'Could not reach Supabase database.',
    };
  }
  };

  if (!includeLeads) {
    inFlightPublicFetch = runFetch().finally(() => {
      inFlightPublicFetch = null;
    });
    return inFlightPublicFetch;
  }

  return runFetch();
}

async function upsertInBatches(
  table: string,
  rows: AnyRow[],
  batchSize = 25,
  conflictColumn = 'id'
): Promise<{ error?: string }> {
  if (!supabase || rows.length === 0) return {};
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await supabase
      .from(table)
      .upsert(chunk, { onConflict: conflictColumn });
    if (error) {
      return { error: `[${table}] ${error.message}` };
    }
  }
  return {};
}

export async function seedInitialDataToSupabase(
  storeData: TWDStoreData
): Promise<{ ok: boolean; error?: string; summary: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
      summary: 'Supabase not configured.',
    };
  }

  try {
    const steps = [
      await upsertInBatches(
        'venues',
        storeData.venues.map((v) => venueToRow(v, { includeId: true })),
        25,
        'id'
      ),
      await upsertInBatches(
        'vendors',
        storeData.vendors.map((v) => vendorToRow(v, { includeId: true })),
        25,
        'id'
      ),
      await upsertInBatches(
        'real_weddings',
        storeData.realWeddings.map((rw) =>
          realWeddingToRow(rw, { includeId: true })
        ),
        20,
        'id'
      ),
      await upsertInBatches(
        'testimonials',
        storeData.testimonials.map((t) =>
          testimonialToRow(t, { includeId: true })
        ),
        25,
        'id'
      ),
      await upsertInBatches(
        'crm_leads',
        storeData.leads.map((l) => leadToRow(l, { includeId: true })),
        25,
        'id'
      ),
      await upsertInBatches(
        'site_settings',
        [
          {
            key: SITE_SETTINGS_KEY,
            value: {
              brand: storeData.brand,
              siteContent: storeData.siteContent,
            },
            updated_at: new Date().toISOString(),
          },
        ],
        1,
        'key'
      ),
      await upsertInBatches(
        'partner_applications',
        (storeData.partnerApplications ?? []).map((p) =>
          partnerApplicationToRow(p, { includeId: true })
        ),
        25,
        'id'
      ),
      await upsertInBatches(
        'job_openings',
        (storeData.jobOpenings ?? []).map((j) =>
          jobOpeningToRow(j, { includeId: true })
        ),
        25,
        'id'
      ),
      await upsertInBatches(
        'job_applications',
        (storeData.jobApplications ?? []).map((a) =>
          jobApplicationToRow(a, { includeId: true })
        ),
        25,
        'id'
      ),
    ];

    const failed = steps.find((s) => s.error);
    if (failed?.error) {
      return {
        ok: false,
        error: failed.error,
        summary: `Seed failed: ${failed.error}`,
      };
    }

    return {
      ok: true,
      summary: `Seeded ${storeData.venues.length} venues, ${storeData.vendors.length} vendors, ${storeData.realWeddings.length} real weddings, ${storeData.testimonials.length} testimonials, ${storeData.leads.length} CRM leads, ${storeData.partnerApplications.length} partner applications, ${storeData.jobOpenings.length} job openings, ${storeData.jobApplications.length} job applications, and site settings to Supabase.`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected error seeding Supabase.';
    return { ok: false, error: message, summary: message };
  }
}

// ---------------- INDIVIDUAL TABLE CRUD HELPERS ----------------

export async function insertVenueInSupabase(
  venue: Venue
): Promise<CloudWriteResult> {
  return insertAutoIdRow('venues', venueToRow(venue, { includeId: false }));
}

export async function upsertVenueInSupabase(
  venue: Venue
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('venues')
    .upsert(venueToRow(venue, { includeId: true }), { onConflict: 'id' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteVenueInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('venues')
    .delete()
    .eq('id', ensureUuid('venue', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertVendorInSupabase(
  vendor: Vendor
): Promise<CloudWriteResult> {
  return insertAutoIdRow('vendors', vendorToRow(vendor, { includeId: false }));
}

export async function upsertVendorInSupabase(
  vendor: Vendor
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('vendors')
    .upsert(vendorToRow(vendor, { includeId: true }), { onConflict: 'id' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteVendorInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('vendors')
    .delete()
    .eq('id', ensureUuid('vendor', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertRealWeddingInSupabase(
  story: RealWedding
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'real_weddings',
    realWeddingToRow(story, { includeId: false })
  );
}

export async function upsertRealWeddingInSupabase(
  story: RealWedding
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('real_weddings')
    .upsert(realWeddingToRow(story, { includeId: true }), { onConflict: 'id' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteRealWeddingInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('real_weddings')
    .delete()
    .eq('id', ensureUuid('real_wedding', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertTestimonialInSupabase(
  item: ClientTestimonial
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'testimonials',
    testimonialToRow(item, { includeId: false })
  );
}

export async function upsertTestimonialInSupabase(
  item: ClientTestimonial
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('testimonials')
    .upsert(testimonialToRow(item, { includeId: true }), { onConflict: 'id' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteTestimonialInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('testimonials')
    .delete()
    .eq('id', ensureUuid('testimonial', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function upsertSiteSettingsInSupabase(
  brand: BrandSettings,
  siteContent: SiteContent
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase.from('site_settings').upsert(
    {
      key: SITE_SETTINGS_KEY,
      value: {
        brand,
        siteContent,
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertLeadInSupabase(
  lead: CRMLead
): Promise<CloudWriteResult> {
  return insertAutoIdRow('crm_leads', leadToRow(lead, { includeId: false }));
}

export async function updateLeadInSupabase(
  lead: CRMLead
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const baseRow = leadToRow(lead, { includeId: true });
  const extendedRow: AnyRow = {
    ...baseRow,
    assigned_to: lead.assignedTo?.trim() || 'Unassigned',
    next_follow_up: lead.nextFollowUpDate?.trim() || null,
  };

  const { error } = await supabase
    .from('crm_leads')
    .upsert(extendedRow, { onConflict: 'id' });

  if (
    error &&
    (error.code === '42703' ||
      error.code === 'PGRST204' ||
      /assigned_to|next_follow_up/i.test(error.message || ''))
  ) {
    const fallback = await supabase
      .from('crm_leads')
      .upsert(baseRow, { onConflict: 'id' });
    return fallback.error
      ? { ok: false, error: fallback.error.message }
      : { ok: true };
  }

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteLeadInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('crm_leads')
    .delete()
    .eq('id', ensureUuid('crm_lead', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertPartnerApplicationInSupabase(
  app: PartnerApplication
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'partner_applications',
    partnerApplicationToRow(app, { includeId: false })
  );
}

export async function updatePartnerApplicationInSupabase(
  app: PartnerApplication
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('partner_applications')
    .upsert(partnerApplicationToRow(app, { includeId: true }), {
      onConflict: 'id',
    });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deletePartnerApplicationInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('partner_applications')
    .delete()
    .eq('id', ensureUuid('partner_application', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertJobOpeningInSupabase(
  job: JobOpening
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'job_openings',
    jobOpeningToRow(job, { includeId: false })
  );
}

export async function upsertJobOpeningInSupabase(
  job: JobOpening
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('job_openings')
    .upsert(jobOpeningToRow(job, { includeId: true }), { onConflict: 'id' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteJobOpeningInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('job_openings')
    .delete()
    .eq('id', ensureUuid('job_opening', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function insertJobApplicationInSupabase(
  app: JobApplication
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'job_applications',
    jobApplicationToRow(app, { includeId: false })
  );
}

export async function updateJobApplicationInSupabase(
  app: JobApplication
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('job_applications')
    .upsert(jobApplicationToRow(app, { includeId: true }), {
      onConflict: 'id',
    });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteJobApplicationInSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('job_applications')
    .delete()
    .eq('id', ensureUuid('job_application', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}

// 10. catalog_categories: id, type, name, slug, display_order, is_active, created_at
export function catalogCategoryToRow(
  cat: CatalogCategory,
  options?: { includeId?: boolean }
): AnyRow {
  const row: AnyRow = {
    type: cat.type,
    name: cat.name,
    slug: cat.slug || slugifyCategoryName(cat.name),
    display_order: cat.displayOrder,
    is_active: cat.isActive,
  };
  if (options?.includeId !== false) {
    row.id = ensureUuid('catalog_category', cat.id);
  }
  return row;
}

export function rowToCatalogCategory(row: AnyRow): CatalogCategory {
  const rawType = asString(row.type, 'venue');
  const type: CatalogCategoryType = rawType === 'vendor' ? 'vendor' : 'venue';
  const name = asString(row.name);
  return {
    id: asString(row.id),
    type,
    name,
    slug: asString(row.slug) || slugifyCategoryName(name),
    displayOrder: asNumber(row.display_order ?? row.displayOrder, 0),
    isActive: asBool(row.is_active ?? row.isActive, true),
    createdAt: asString(
      row.created_at ?? row.createdAt,
      new Date().toISOString()
    ),
  };
}

export async function insertCatalogCategoryInSupabase(
  cat: CatalogCategory
): Promise<CloudWriteResult> {
  return insertAutoIdRow(
    'catalog_categories',
    catalogCategoryToRow(cat, { includeId: false })
  );
}

export async function upsertCatalogCategoryInSupabase(
  cat: CatalogCategory
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('catalog_categories')
    .upsert(catalogCategoryToRow(cat, { includeId: true }), {
      onConflict: 'id',
    });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCatalogCategoryFromSupabase(
  id: string
): Promise<CloudWriteResult> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { error } = await supabase
    .from('catalog_categories')
    .delete()
    .eq('id', ensureUuid('catalog_category', id));
  return error ? { ok: false, error: error.message } : { ok: true };
}
