'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActiveView,
  AtelierShowcaseSettings,
  BrandSettings,
  CatalogCategory,
  CatalogCategoryType,
  CelebrationTheme,
  ClientTestimonial,
  CMS_LIMITS,
  CRMLead,
  DEFAULT_CATALOG_CATEGORIES,
  DirectoryFilters,
  FounderContent,
  HeroSlideItem,
  InquiryPrefill,
  JobApplication,
  JobApplicationStatus,
  JobOpening,
  LEAD_STAGES,
  LeadNote,
  LeadSource,
  LeadStatus,
  PartnerApplication,
  ProcessTimelineStageItem,
  QuizStepItem,
  RealWedding,
  ScenographyItem,
  SignatureExperienceItem,
  SiteContent,
  slugifyCategoryName,
  TeamMember,
  TimelineLineStyle,
  TrendingLocationItem,
  TWDStoreData,
  VENDOR_CATEGORIES,
  Vendor,
  VendorCategory,
  VENUE_CATEGORIES,
  Venue,
  VenueCategory,
  WhyChooseCardItem,
} from '@/lib/twd-types';
import {
  DEFAULT_ATELIER_SHOWCASE,
  DEFAULT_PROCESS_STAGES,
  DEFAULT_QUIZ_STEPS,
  DEFAULT_SIGNATURE_EXPERIENCES,
  DEFAULT_TIMELINE_LINE_STYLE,
  DEFAULT_TRENDING_LOCATIONS,
  DEFAULT_WHY_CHOOSE_CARDS,
  INITIAL_SITE_CONTENT,
  INITIAL_STORE_DATA,
} from '@/lib/twd-seed';
import {
  BudgetPricingConfig,
  DEFAULT_BUDGET_CONFIG,
  normalizeBudgetPricingConfig,
} from '@/lib/budgetPricingConfig';
import { withTimeout } from '@/lib/utils';
import { logAdminAction } from '@/lib/auditLog';

function compactDiffValue(val: unknown): string {
  if (val === undefined || val === null || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 60 ? `${trimmed.slice(0, 57)}...` : trimmed;
  }
  if (Array.isArray(val)) return `${val.length} item${val.length === 1 ? '' : 's'}`;
  return 'Updated';
}

function buildPatchDiff(
  prevObj: Record<string, unknown> | undefined,
  patchObj: Record<string, unknown>
): {
  before: Record<string, string>;
  after: Record<string, string>;
  summary: string;
} {
  const before: Record<string, string> = {};
  const after: Record<string, string> = {};
  const parts: string[] = [];

  for (const [key, nextVal] of Object.entries(patchObj)) {
    const prevVal = prevObj?.[key];
    if (JSON.stringify(prevVal) === JSON.stringify(nextVal)) continue;
    const prevLabel = compactDiffValue(prevVal);
    const nextLabel = compactDiffValue(nextVal);
    before[key] = prevLabel;
    after[key] = nextLabel;
    parts.push(`${key}: ${prevLabel} → ${nextLabel}`);
  }

  const summary =
    parts.length > 0
      ? parts.slice(0, 2).join(' · ') +
        (parts.length > 2 ? ` (+${parts.length - 2} more)` : '')
      : `Edited fields: ${Object.keys(patchObj).join(', ')}`;

  return { before, after, summary };
}
import {
  CLOUDINARY_UPLOAD_PRESET,
  isCloudinaryConfigured,
  isSupabaseConfigured,
  supabase,
  SUPABASE_STORAGE_BUCKET,
} from '@/lib/supabaseClient';
import {
  deleteCatalogCategoryFromSupabase,
  deleteJobApplicationInSupabase,
  deleteJobOpeningInSupabase,
  deleteLeadInSupabase,
  deletePartnerApplicationInSupabase,
  deleteRealWeddingInSupabase,
  deleteTestimonialInSupabase,
  deleteVendorInSupabase,
  deleteVenueInSupabase,
  fetchAllFromSupabase,
  generateUuid,
  insertCatalogCategoryInSupabase,
  insertJobApplicationInSupabase,
  insertJobOpeningInSupabase,
  insertLeadInSupabase,
  insertPartnerApplicationInSupabase,
  insertRealWeddingInSupabase,
  insertTestimonialInSupabase,
  insertVendorInSupabase,
  insertVenueInSupabase,
  seedInitialDataToSupabase,
  updateJobApplicationInSupabase,
  updateLeadInSupabase,
  updatePartnerApplicationInSupabase,
  upsertCatalogCategoryInSupabase,
  upsertJobOpeningInSupabase,
  upsertRealWeddingInSupabase,
  upsertSiteSettingsInSupabase,
  upsertTestimonialInSupabase,
  upsertVendorInSupabase,
  upsertVenueInSupabase,
} from '@/lib/supabase-sync';

const STORAGE_KEY = 'twd_data_v1';
const CURRENT_SCHEMA_REVISION = 6;

const VIEW_TO_PATH: Record<ActiveView, string> = {
  home: '/',
  venues: '/venues',
  vendors: '/vendors',
  'real-wedding': '/real-weddings',
  partner: '/partner',
  careers: '/careers',
  contact: '/contact',
  admin: '/atelier-control',
};

const PATH_TO_VIEW: Record<string, ActiveView> = {
  '/': 'home',
  '/venues': 'venues',
  '/vendors': 'vendors',
  '/real-weddings': 'real-wedding',
  '/partner': 'partner',
  '/careers': 'careers',
  '/contact': 'contact',
  '/atelier-control': 'admin',
};

function scrollWindowToTop() {
  if (typeof window === 'undefined') return;
  const prefersReduced = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  window.scrollTo({
    top: 0,
    behavior: prefersReduced ? 'auto' : 'smooth',
  });
}

// Module-level cached external store for zero-flicker SSR + localStorage sync
let clientSnapshotCache: TWDStoreData | null = null;
const storeListeners = new Set<() => void>();

function hasAllFourteenVendorCategories(vendors: Vendor[]): boolean {
  const present = new Set(vendors.map((v) => v.category));
  return VENDOR_CATEGORIES.every((cat) => present.has(cat));
}

function normalizeLeadStatus(rawStatus: string | undefined): LeadStatus {
  if (!rawStatus) return 'New Lead';
  if (rawStatus === 'New') return 'New Lead';
  if (rawStatus === 'Confirmed') return 'Booked';
  if ((LEAD_STAGES as readonly string[]).includes(rawStatus)) {
    return rawStatus as LeadStatus;
  }
  return 'New Lead';
}

function inferLeadSource(lead: Partial<CRMLead>): LeadSource {
  if (
    lead.source === 'Contact' ||
    lead.source === 'Budget Calculator' ||
    lead.source === 'Wedding Quiz' ||
    lead.source === 'Venue' ||
    lead.source === 'Vendor' ||
    lead.source === 'Proposal PDF Download'
  ) {
    return lead.source;
  }
  const interest = (lead.interestedIn || '').toLowerCase();
  if (interest.includes('proposal pdf download')) return 'Proposal PDF Download';
  if (interest.includes('wedding quiz') || lead.quizResponses)
    return 'Wedding Quiz';
  if (interest.includes('budget calculator')) return 'Budget Calculator';
  if (interest.startsWith('venue:')) return 'Venue';
  if (
    VENDOR_CATEGORIES.some((cat) =>
      interest.startsWith(`${cat.toLowerCase()}:`)
    )
  ) {
    return 'Vendor';
  }
  return 'Contact';
}

function normalizeLeads(rawLeads: unknown): CRMLead[] {
  if (!Array.isArray(rawLeads) || rawLeads.length === 0) {
    return INITIAL_STORE_DATA.leads;
  }

  // Upgrade older default 3-lead seed cleanly if user hasn't added custom leads yet
  const parsed = rawLeads as Partial<CRMLead>[];
  const isOnlyOldSeed =
    parsed.length === 3 &&
    parsed.every(
      (l) => l.id === 'lead-01' || l.id === 'lead-02' || l.id === 'lead-03'
    );
  if (isOnlyOldSeed) {
    return INITIAL_STORE_DATA.leads;
  }

  return parsed.map((l, idx) => ({
    id: l.id || `lead-migrated-${idx}`,
    coupleName: l.coupleName || 'Unnamed Inquiry',
    email: l.email || '',
    phone: l.phone || '',
    eventDate: l.eventDate || 'Flexible Dates',
    location: l.location || 'Delhi NCR',
    guestCount: l.guestCount || '300–700',
    theme: l.theme || 'Royal Heritage',
    budgetRange: l.budgetRange || '₹75L – ₹1.5 Cr',
    estimatedValueLakhs: l.estimatedValueLakhs,
    interestedIn: l.interestedIn || 'Complete Wedding Planning',
    source: inferLeadSource(l),
    message: l.message || '',
    status: normalizeLeadStatus(l.status),
    createdAt: l.createdAt || new Date().toISOString(),
    nextFollowUpDate: l.nextFollowUpDate,
    notes: Array.isArray(l.notes) ? l.notes : [],
    budgetBreakdown: Array.isArray(l.budgetBreakdown)
      ? l.budgetBreakdown
      : undefined,
    quizResponses: l.quizResponses ? l.quizResponses : undefined,
  }));
}

function normalizeSiteContent(raw: Partial<SiteContent> | undefined): SiteContent {
  const isLegacyPlaceholderFounder =
    raw?.founder?.name === 'Meera Raghuvanshi';

  const normalizedFounder: FounderContent = isLegacyPlaceholderFounder
    ? INITIAL_SITE_CONTENT.founder
    : {
        ...INITIAL_SITE_CONTENT.founder,
        ...(raw?.founder || {}),
        bioParagraphs:
          Array.isArray(raw?.founder?.bioParagraphs) &&
          raw.founder.bioParagraphs.length > 0
            ? raw.founder.bioParagraphs
            : INITIAL_SITE_CONTENT.founder.bioParagraphs,
      };

  const rawTeam =
    Array.isArray(raw?.teamMembers) && raw.teamMembers.length > 0
      ? raw.teamMembers.slice(0, CMS_LIMITS.TEAM_MEMBERS).map((member) =>
          member.isFounder && member.name === 'Meera Raghuvanshi'
            ? INITIAL_SITE_CONTENT.teamMembers[0]
            : member
        )
      : INITIAL_SITE_CONTENT.teamMembers.map((member) =>
          member.isFounder
            ? {
                ...member,
                name: normalizedFounder.name,
                role: normalizedFounder.role,
                photoUrl: normalizedFounder.portraitUrl,
              }
            : member
        );

  const rawHeroSlides =
    Array.isArray(raw?.heroSlides) && raw.heroSlides.length > 0
      ? raw.heroSlides.slice(0, CMS_LIMITS.HERO_SLIDES).map((slide, idx) => {
          const ext = slide as HeroSlideItem & {
            video_url?: string;
            poster_url?: string;
          };
          const rawVideo = (ext.videoUrl || ext.video_url || '').trim();
          return {
            ...slide,
            id: slide.id || `hero-slide-${idx + 1}`,
            indexLabel: slide.indexLabel || String(idx + 1).padStart(2, '0'),
            videoUrl: rawVideo.includes('assets.mixkit.co') ? '' : rawVideo,
            posterUrl:
              (ext.posterUrl || ext.poster_url || '').trim() ||
              '/images/hero-destination-palace.jpg',
          };
        })
      : INITIAL_SITE_CONTENT.heroSlides;

  return {
    heroSlides: rawHeroSlides,
    scenographyItems:
      Array.isArray(raw?.scenographyItems) && raw.scenographyItems.length > 0
        ? raw.scenographyItems.slice(0, CMS_LIMITS.SCENOGRAPHY_ITEMS)
        : INITIAL_SITE_CONTENT.scenographyItems,
    founder: normalizedFounder,
    teamMembers: rawTeam,
    atelierShowcase: {
      ...DEFAULT_ATELIER_SHOWCASE,
      ...(raw?.atelierShowcase || {}),
    },
    signatureExperiences:
      Array.isArray(raw?.signatureExperiences) &&
      raw.signatureExperiences.length > 0
        ? raw.signatureExperiences
        : DEFAULT_SIGNATURE_EXPERIENCES,
    trendingLocations:
      Array.isArray(raw?.trendingLocations) && raw.trendingLocations.length > 0
        ? raw.trendingLocations
        : DEFAULT_TRENDING_LOCATIONS,
    whyChooseCards:
      Array.isArray(raw?.whyChooseCards) && raw.whyChooseCards.length > 0
        ? raw.whyChooseCards
        : DEFAULT_WHY_CHOOSE_CARDS,
    timelineLineStyle:
      raw?.timelineLineStyle &&
      [
        'royal-thread',
        'minimal-gold',
        'dotted-heritage',
        'glowing-track',
      ].includes(raw.timelineLineStyle)
        ? raw.timelineLineStyle
        : DEFAULT_TIMELINE_LINE_STYLE,
    processStages:
      Array.isArray(raw?.processStages) && raw.processStages.length > 0
        ? raw.processStages
        : DEFAULT_PROCESS_STAGES,
    budgetPricingConfig: normalizeBudgetPricingConfig(
      raw?.budgetPricingConfig || DEFAULT_BUDGET_CONFIG
    ),
    quizSteps:
      Array.isArray(raw?.quizSteps) && raw.quizSteps.length > 0
        ? raw.quizSteps
        : DEFAULT_QUIZ_STEPS,
  };
}

function readStoreFromLocalStorage(): TWDStoreData {
  if (clientSnapshotCache) return clientSnapshotCache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TWDStoreData>;
      if (parsed && Array.isArray(parsed.venues) && parsed.venues.length > 0) {
        const needsVendorUpgrade =
          !Array.isArray(parsed.vendors) ||
          ((parsed.schemaRevision ?? 1) < 2 &&
            (parsed.vendors.length < 70 ||
              !hasAllFourteenVendorCategories(parsed.vendors)));

        const needsSchemaUpgrade =
          (parsed.schemaRevision ?? 1) < CURRENT_SCHEMA_REVISION ||
          !parsed.siteContent ||
          !Array.isArray(parsed.siteContent.teamMembers) ||
          !Array.isArray(parsed.testimonials) ||
          !Array.isArray(parsed.partnerApplications);

        const merged: TWDStoreData = {
          version: 'twd_data_v1',
          schemaRevision: CURRENT_SCHEMA_REVISION,
          venues: parsed.venues,
          vendors: needsVendorUpgrade
            ? INITIAL_STORE_DATA.vendors
            : (parsed.vendors as Vendor[]),
          realWeddings:
            Array.isArray(parsed.realWeddings) && parsed.realWeddings.length > 0
              ? parsed.realWeddings
              : INITIAL_STORE_DATA.realWeddings,
          testimonials:
            Array.isArray(parsed.testimonials) && parsed.testimonials.length > 0
              ? parsed.testimonials
              : INITIAL_STORE_DATA.testimonials,
          leads: normalizeLeads(parsed.leads),
          partnerApplications: Array.isArray(parsed.partnerApplications)
            ? parsed.partnerApplications
            : INITIAL_STORE_DATA.partnerApplications,
          jobOpenings:
            Array.isArray(parsed.jobOpenings) && parsed.jobOpenings.length > 0
              ? parsed.jobOpenings
              : INITIAL_STORE_DATA.jobOpenings,
          jobApplications: Array.isArray(parsed.jobApplications)
            ? parsed.jobApplications
            : INITIAL_STORE_DATA.jobApplications,
          siteContent: normalizeSiteContent(parsed.siteContent),
          brand: {
            ...INITIAL_STORE_DATA.brand,
            ...(parsed.brand || {}),
          },
          shortlistedVenueIds: Array.isArray(parsed.shortlistedVenueIds)
            ? parsed.shortlistedVenueIds
            : [],
          shortlistedVendorIds: Array.isArray(parsed.shortlistedVendorIds)
            ? parsed.shortlistedVendorIds
            : [],
        };

        clientSnapshotCache = merged;
        if (needsVendorUpgrade || needsSchemaUpgrade) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // Gracefully ignore write error during initial migration
          }
        }
        return clientSnapshotCache;
      }
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(INITIAL_STORE_DATA)
    );
  } catch {
    // Ignore storage access errors
  }
  clientSnapshotCache = INITIAL_STORE_DATA;
  return clientSnapshotCache;
}

function writeStoreToLocalStorage(
  next: TWDStoreData
): { ok: boolean; nearQuota: boolean; error?: string } {
  clientSnapshotCache = next;
  let ok = true;
  let nearQuota = false;
  let error: string | undefined;

  try {
    const serialized = JSON.stringify(next);
    // Warn if approaching ~3.8MB (typical browser 5MB localStorage ceiling)
    if (serialized.length > 3.8 * 1024 * 1024) {
      nearQuota = true;
    }
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    ok = false;
    nearQuota = true;
    error =
      'Browser localStorage is nearly full. Use external image URLs or remove large uploaded photos to ensure all changes persist across reloads.';
  }

  storeListeners.forEach((listener) => listener());
  return { ok, nearQuota, error };
}

function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      clientSnapshotCache = null;
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorageEvent);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

function getServerSnapshot(): TWDStoreData {
  return INITIAL_STORE_DATA;
}

export const DEFAULT_FILTERS: DirectoryFilters = {
  location: '',
  venueCategory: '',
  vendorCategory: '',
  vendorSubCategory: '',
  guestCount: '',
  theme: '',
  budgetRange: '',
  sortBy: 'relevance',
  searchQuery: '',
  featuredOnly: false,
  shortlistedOnly: false,
};

export type NewLeadInput = Omit<
  CRMLead,
  'id' | 'status' | 'createdAt' | 'source' | 'notes'
> & {
  source?: LeadSource;
  notes?: LeadNote[];
};

export interface AddLeadAsyncResult {
  ok: boolean;
  lead?: CRMLead;
  error?: string;
}

export type NewPartnerApplicationInput = Omit<
  PartnerApplication,
  'id' | 'status' | 'createdAt' | 'reviewedAt' | 'publishedListingId' | 'adminNote'
>;

export type NewJobOpeningInput = Omit<JobOpening, 'id' | 'createdAt'>;

export type NewJobApplicationInput = Omit<
  JobApplication,
  'id' | 'status' | 'createdAt' | 'hrNotes'
>;

export interface CloudSyncStatus {
  supabaseConfigured: boolean;
  cloudinaryConfigured: boolean;
  storageBucket: string;
  cloudinaryPreset: string;
  connectionState: 'unconfigured' | 'syncing' | 'connected' | 'error';
  isRemoteEmpty: boolean;
  isSeeding: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  remoteCounts: {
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
}

export interface ClientSessionUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  isClient: boolean;
}

export const PENDING_SHORTLIST_STORAGE_KEY = 'twd_pending_shortlist_item';

interface PendingShortlistPayload {
  item_type: 'venue' | 'vendor';
  item_id: string;
  item_name: string;
  item_image: string | null;
  item_location: string | null;
}

interface TWDContextValue {
  data: TWDStoreData;
  isHydrated: boolean;
  clientUser: ClientSessionUser | null;
  signOutClient: () => Promise<void>;
  cloudStatus: CloudSyncStatus;
  syncFromSupabase: (includeLeads?: boolean) => Promise<void>;
  seedSupabaseWithCurrentData: () => Promise<{ ok: boolean; message: string }>;
  storageWarning: string | null;
  clearStorageWarning: () => void;
  globalToast: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
  activeView: ActiveView;
  navigateTo: (view: ActiveView) => void;
  filters: DirectoryFilters;
  setFilters: React.Dispatch<React.SetStateAction<DirectoryFilters>>;
  resetFilters: () => void;
  applyShortlistAndNavigate: (
    partial: Partial<DirectoryFilters>,
    explicitView?: ActiveView
  ) => void;
  inquiryPrefill: InquiryPrefill | null;
  startInquiry: (prefill?: InquiryPrefill) => void;
  clearInquiryPrefill: () => void;
  focusedEntity: {
    type: 'venue' | 'vendor' | 'real-wedding';
    id: string;
  } | null;
  openEntityDetail: (
    type: 'venue' | 'vendor' | 'real-wedding',
    id: string
  ) => void;
  clearFocusedEntity: () => void;
  // Shortlist Heart Actions
  toggleVenueShortlist: (id: string) => void;
  toggleVendorShortlist: (id: string) => void;
  // Venues CMS (Unlimited)
  addVenue: (venue: Omit<Venue, 'id'>) => void;
  updateVenue: (id: string, patch: Partial<Omit<Venue, 'id'>>) => void;
  deleteVenue: (id: string) => void;
  toggleVenueFeatured: (id: string) => void;
  toggleVenuePublished: (id: string) => void;
  // Vendors CMS (Unlimited)
  addVendor: (vendor: Omit<Vendor, 'id'>) => void;
  updateVendor: (id: string, patch: Partial<Omit<Vendor, 'id'>>) => void;
  deleteVendor: (id: string) => void;
  toggleVendorFeatured: (id: string) => void;
  toggleVendorPublished: (id: string) => void;
  // Real Weddings CMS (Max 10)
  addRealWedding: (story: Omit<RealWedding, 'id'>) => boolean;
  updateRealWedding: (
    id: string,
    patch: Partial<Omit<RealWedding, 'id'>>
  ) => void;
  deleteRealWedding: (id: string) => void;
  // Testimonials CMS (Max 12)
  addTestimonial: (item: Omit<ClientTestimonial, 'id'>) => boolean;
  updateTestimonial: (
    id: string,
    patch: Partial<Omit<ClientTestimonial, 'id'>>
  ) => void;
  deleteTestimonial: (id: string) => void;
  // Website Media & Content CMS
  updateBrandLogo: (
    logoDataUrl: string | null,
    logoFileName: string | null
  ) => void;
  updateBrandSettings: (patch: Partial<BrandSettings>) => void;
  addHeroSlide: (slide: Omit<HeroSlideItem, 'id'>) => boolean;
  updateHeroSlide: (
    id: string,
    patch: Partial<Omit<HeroSlideItem, 'id'>>
  ) => void;
  deleteHeroSlide: (id: string) => void;
  addScenographyItem: (item: Omit<ScenographyItem, 'id'>) => boolean;
  updateScenographyItem: (
    id: string,
    patch: Partial<Omit<ScenographyItem, 'id'>>
  ) => void;
  deleteScenographyItem: (id: string) => void;
  updateFounderContent: (patch: Partial<FounderContent>) => void;
  updateAtelierShowcase: (patch: Partial<AtelierShowcaseSettings>) => void;
  updateSignatureExperiences: (items: SignatureExperienceItem[]) => void;
  updateTrendingLocations: (items: TrendingLocationItem[]) => void;
  updateWhyChooseCards: (items: WhyChooseCardItem[]) => void;
  updateProcessTimeline: (
    lineStyle: TimelineLineStyle,
    stages: ProcessTimelineStageItem[]
  ) => void;
  updateBudgetPricingConfig: (config: BudgetPricingConfig) => void;
  updateQuizSteps: (steps: QuizStepItem[]) => void;
  // Founder & Team CMS (Max 4 Members)
  addTeamMember: (member: Omit<TeamMember, 'id'>) => boolean;
  updateTeamMember: (
    id: string,
    patch: Partial<Omit<TeamMember, 'id'>>
  ) => void;
  deleteTeamMember: (id: string) => void;
  // Partner Applications Onboarding & Verification
  addPartnerApplication: (input: NewPartnerApplicationInput) => PartnerApplication;
  approvePartnerApplication: (
    id: string,
    adminNote?: string
  ) => {
    ok: boolean;
    listingId?: string;
    partnerType?: 'venue' | 'vendor';
    listingName?: string;
  };
  rejectPartnerApplication: (id: string, adminNote?: string) => void;
  deletePartnerApplication: (id: string) => void;
  // Careers & Hiring (Job Openings CMS + Applications HR)
  addJobOpening: (input: NewJobOpeningInput) => JobOpening;
  updateJobOpening: (
    id: string,
    patch: Partial<Omit<JobOpening, 'id' | 'createdAt'>>
  ) => void;
  toggleJobOpeningActive: (id: string) => void;
  deleteJobOpening: (id: string) => void;
  addJobApplication: (input: NewJobApplicationInput) => JobApplication;
  updateJobApplicationStatus: (id: string, status: JobApplicationStatus) => void;
  updateJobApplicationNotes: (id: string, hrNotes: string) => void;
  deleteJobApplication: (id: string) => void;
  // CRM Leads Pipeline
  addLead: (lead: NewLeadInput) => CRMLead;
  addLeadAsync: (lead: NewLeadInput) => Promise<AddLeadAsyncResult>;
  updateLeadStatus: (id: string, status: LeadStatus) => void;
  updateLeadDetails: (
    id: string,
    patch: Partial<
      Pick<
        CRMLead,
        | 'assignedTo'
        | 'nextFollowUpDate'
        | 'estimatedValueLakhs'
        | 'budgetRange'
      >
    >
  ) => void;
  addLeadNote: (leadId: string, text: string) => void;
  deleteLeadNote: (leadId: string, noteId: string) => void;
  deleteLead: (id: string) => void;
  // Dynamic Catalog Categories (Venues & Vendors)
  catalogCategories: CatalogCategory[];
  venueCategories: string[];
  vendorCategories: string[];
  addCatalogCategory: (input: {
    type: CatalogCategoryType;
    name: string;
    displayOrder?: number;
  }) => CatalogCategory | null;
  updateCatalogCategory: (
    id: string,
    patch: Partial<Pick<CatalogCategory, 'name' | 'slug' | 'displayOrder' | 'isActive'>>
  ) => void;
  deleteCatalogCategory: (id: string) => void;
  // Backup & Reset
  resetToDefaultData: (preserveBrand?: boolean) => void;
}

const TWDDataContext = createContext<TWDContextValue | null>(null);

export function TWDDataProvider({
  children,
  initialView = 'home',
}: {
  children: React.ReactNode;
  initialView?: ActiveView;
}) {
  const [data, setData] = useState<TWDStoreData>(INITIAL_STORE_DATA);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setData(readStoreFromLocalStorage());
    setIsHydrated(true);
    return subscribeStore(() => {
      setData(readStoreFromLocalStorage());
    });
  }, []);
  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  const [filters, setFilters] = useState<DirectoryFilters>(DEFAULT_FILTERS);
  const [inquiryPrefill, setInquiryPrefill] = useState<InquiryPrefill | null>(
    null
  );
  const [focusedEntity, setFocusedEntity] = useState<{
    type: 'venue' | 'vendor' | 'real-wedding';
    id: string;
  } | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [clientUser, setClientUser] = useState<ClientSessionUser | null>(null);
  const clientUserRef = useRef<ClientSessionUser | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>({
    supabaseConfigured: isSupabaseConfigured,
    cloudinaryConfigured: isCloudinaryConfigured,
    storageBucket: SUPABASE_STORAGE_BUCKET,
    cloudinaryPreset: CLOUDINARY_UPLOAD_PRESET,
    connectionState: isSupabaseConfigured ? 'syncing' : 'unconfigured',
    isRemoteEmpty: false,
    isSeeding: false,
    lastSyncedAt: null,
    lastError: null,
    remoteCounts: {
      venues: 0,
      vendors: 0,
      realWeddings: 0,
      testimonials: 0,
      leads: 0,
      partnerApplications: 0,
      jobOpenings: 0,
      jobApplications: 0,
      siteSettings: 0,
    },
  });

  const clearStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setGlobalToast(null);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(toastTimerRef.current);
    }
    setGlobalToast(message);
    if (typeof window !== 'undefined') {
      toastTimerRef.current = window.setTimeout(() => {
        setGlobalToast(null);
        toastTimerRef.current = null;
      }, 4500);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Keep activeView synced with browser back/forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const matched = PATH_TO_VIEW[window.location.pathname] ?? 'home';
      setActiveView(matched);
      scrollWindowToTop();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const persistData = useCallback(
    (updater: (prev: TWDStoreData) => TWDStoreData): TWDStoreData => {
      const current = readStoreFromLocalStorage();
      const next = updater(current);
      const res = writeStoreToLocalStorage(next);
      if (!res.ok && res.error) {
        setStorageWarning(res.error);
      } else if (res.nearQuota) {
        setStorageWarning(
          'Local browser cache is nearing capacity. Cloud-hosted URLs keep browser storage light.'
        );
      }
      return next;
    },
    []
  );

  // Track Supabase Client Auth session, hydrate client_shortlists, and flush pending shortlist items
  const syncClientShortlistSession = useCallback(
    async (
      user: {
        id: string;
        email?: string | null;
        user_metadata?: Record<string, unknown>;
        app_metadata?: Record<string, unknown>;
      } | null
    ) => {
      if (!user) {
        clientUserRef.current = null;
        setClientUser(null);
        return;
      }

      const metaRole =
        typeof user.user_metadata?.role === 'string'
          ? user.user_metadata.role.trim().toLowerCase()
          : '';
      const appRole =
        typeof user.app_metadata?.role === 'string'
          ? user.app_metadata.role.trim().toLowerCase()
          : '';
      const email = (user.email ?? '').trim().toLowerCase();
      const fullName =
        (typeof user.user_metadata?.full_name === 'string' &&
          user.user_metadata.full_name.trim()) ||
        email.split('@')[0] ||
        'Guest';
      const phone =
        typeof user.user_metadata?.phone === 'string'
          ? user.user_metadata.phone.trim()
          : '';

      const nextClientUser: ClientSessionUser = {
        id: user.id,
        email,
        fullName,
        phone,
        isClient: metaRole === 'client' || appRole === 'client',
      };
      clientUserRef.current = nextClientUser;
      setClientUser(nextClientUser);

      if (!supabase) return;

      try {
        // Check if there is a pending shortlist item captured before sign-in
        let pendingItem: PendingShortlistPayload | null = null;
        if (typeof window !== 'undefined') {
          const rawPending = window.sessionStorage.getItem(
            PENDING_SHORTLIST_STORAGE_KEY
          );
          if (rawPending) {
            try {
              pendingItem = JSON.parse(rawPending) as PendingShortlistPayload;
            } catch {
              pendingItem = null;
            }
            window.sessionStorage.removeItem(PENDING_SHORTLIST_STORAGE_KEY);
          }
        }

        if (pendingItem?.item_id && pendingItem?.item_type) {
          await supabase.from('client_shortlists').upsert(
            {
              user_id: user.id,
              item_type: pendingItem.item_type,
              item_id: pendingItem.item_id,
              item_name: pendingItem.item_name || 'Saved Selection',
              item_image: pendingItem.item_image,
              item_location: pendingItem.item_location,
            },
            { onConflict: 'user_id,item_type,item_id' }
          );
          showToast(`Saved ${pendingItem.item_name} to your shortlist!`);
        }

        const { data: rows, error } = await supabase
          .from('client_shortlists')
          .select('item_type, item_id')
          .eq('user_id', user.id);

        if (!error && Array.isArray(rows)) {
          const remoteVenues = rows
            .filter((r) => r.item_type === 'venue' && r.item_id)
            .map((r) => String(r.item_id));
          const remoteVendors = rows
            .filter((r) => r.item_type === 'vendor' && r.item_id)
            .map((r) => String(r.item_id));

          persistData((prev) => ({
            ...prev,
            shortlistedVenueIds: Array.from(
              new Set([
                ...remoteVenues,
                ...(pendingItem?.item_type === 'venue'
                  ? [pendingItem.item_id]
                  : []),
              ])
            ),
            shortlistedVendorIds: Array.from(
              new Set([
                ...remoteVendors,
                ...(pendingItem?.item_type === 'vendor'
                  ? [pendingItem.item_id]
                  : []),
              ])
            ),
          }));
        }
      } catch {
        // Non-blocking if client_shortlists table is not yet created
      }
    },
    [persistData, showToast]
  );

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;
    let active = true;

    void client.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      void syncClientShortlistSession(sessionData.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      void syncClientShortlistSession(nextSession?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [syncClientShortlistSession]);

  const signOutClient = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => null);
    }
    clientUserRef.current = null;
    setClientUser(null);
    persistData((prev) => ({
      ...prev,
      shortlistedVenueIds: [],
      shortlistedVendorIds: [],
    }));
  }, [persistData]);

  const reportCloudWrite = useCallback(
    (result: { ok: boolean; error?: string }, actionLabel: string) => {
      if (!result.ok && result.error) {
        setCloudStatus((prev) => ({
          ...prev,
          lastError: `${actionLabel}: ${result.error}`,
        }));
        showToast(
          `Saved locally, but Supabase sync failed (${actionLabel}): ${result.error}`
        );
      } else if (isSupabaseConfigured) {
        setCloudStatus((prev) => ({
          ...prev,
          connectionState: 'connected',
          isRemoteEmpty: false,
          lastError: null,
          lastSyncedAt: new Date().toISOString(),
        }));
      }
    },
    [showToast]
  );

  const applySupabaseResult = useCallback(
    (
      res: Awaited<ReturnType<typeof fetchAllFromSupabase>>,
      includeLeads: boolean
    ) => {
      if (!res.connected) {
        setCloudStatus((prev) => ({
          ...prev,
          connectionState: 'error',
          lastError:
            res.error ||
            'Could not connect to Supabase tables. Using local cache.',
        }));
        return;
      }

      const hasAnyRemoteData =
        Boolean(res.partialData.venues?.length) ||
        Boolean(res.partialData.vendors?.length) ||
        Boolean(res.partialData.realWeddings?.length) ||
        Boolean(res.partialData.testimonials?.length) ||
        Boolean(res.partialData.leads?.length) ||
        Boolean(res.partialData.partnerApplications?.length) ||
        Boolean(res.partialData.jobOpenings?.length) ||
        Boolean(res.partialData.jobApplications?.length) ||
        Boolean(res.partialData.catalogCategories?.length) ||
        Boolean(res.partialData.brand) ||
        Boolean(res.partialData.siteContent);

      if (hasAnyRemoteData) {
        persistData((prev) => ({
          ...prev,
          venues:
            res.partialData.venues && res.partialData.venues.length > 0
              ? res.partialData.venues
              : prev.venues,
          vendors:
            res.partialData.vendors && res.partialData.vendors.length > 0
              ? res.partialData.vendors
              : prev.vendors,
          realWeddings:
            res.partialData.realWeddings &&
            res.partialData.realWeddings.length > 0
              ? res.partialData.realWeddings
              : prev.realWeddings,
          testimonials:
            res.partialData.testimonials &&
            res.partialData.testimonials.length > 0
              ? res.partialData.testimonials
              : prev.testimonials,
          leads:
            includeLeads &&
            res.partialData.leads &&
            res.partialData.leads.length > 0
              ? normalizeLeads(res.partialData.leads)
              : prev.leads,
          partnerApplications:
            includeLeads &&
            res.partialData.partnerApplications &&
            res.partialData.partnerApplications.length > 0
              ? res.partialData.partnerApplications
              : prev.partnerApplications,
          jobOpenings:
            res.partialData.jobOpenings &&
            res.partialData.jobOpenings.length > 0
              ? res.partialData.jobOpenings
              : prev.jobOpenings,
          jobApplications:
            includeLeads &&
            res.partialData.jobApplications &&
            res.partialData.jobApplications.length > 0
              ? res.partialData.jobApplications
              : prev.jobApplications,
          catalogCategories:
            res.partialData.catalogCategories &&
            res.partialData.catalogCategories.length > 0
              ? res.partialData.catalogCategories
              : prev.catalogCategories,
          brand: res.partialData.brand
            ? { ...prev.brand, ...res.partialData.brand }
            : prev.brand,
          siteContent: res.partialData.siteContent
            ? normalizeSiteContent(res.partialData.siteContent)
            : prev.siteContent,
        }));
      }

      setCloudStatus((prev) => ({
        ...prev,
        supabaseConfigured: true,
        connectionState: 'connected',
        isRemoteEmpty: res.isEmpty,
        lastSyncedAt: new Date().toISOString(),
        lastError: null,
        remoteCounts: {
          ...res.counts,
          leads: includeLeads ? res.counts.leads : prev.remoteCounts.leads,
          partnerApplications: includeLeads
            ? res.counts.partnerApplications
            : prev.remoteCounts.partnerApplications,
          jobApplications: includeLeads
            ? res.counts.jobApplications
            : prev.remoteCounts.jobApplications,
        },
      }));
    },
    [persistData]
  );

  const syncFromSupabase = useCallback(
    async (includeLeads = false) => {
      if (!isSupabaseConfigured) {
        setCloudStatus((prev) => ({
          ...prev,
          supabaseConfigured: false,
          connectionState: 'unconfigured',
        }));
        return;
      }

      setCloudStatus((prev) => ({
        ...prev,
        connectionState: 'syncing',
        lastError: null,
      }));

      let resolved = false;
      try {
        const res = await withTimeout(
          fetchAllFromSupabase({ includeLeads }),
          8000,
          'Supabase data sync'
        );
        applySupabaseResult(res, includeLeads);
        resolved = true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to sync data from Supabase.';
        setCloudStatus((prev) => ({
          ...prev,
          connectionState: 'error',
          lastError: message,
        }));
        resolved = true;
      } finally {
        if (!resolved) {
          setCloudStatus((prev) => ({
            ...prev,
            connectionState: prev.connectionState === 'syncing' ? 'error' : prev.connectionState,
            lastError:
              prev.lastError || 'Supabase sync was interrupted before completing.',
          }));
        }
      }
    },
    [applySupabaseResult]
  );

  const seedSupabaseWithCurrentData = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        message:
          'Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first to seed Supabase.',
      };
    }

    setCloudStatus((prev) => ({ ...prev, isSeeding: true, lastError: null }));
    const current = readStoreFromLocalStorage();
    const datasetToSeed: TWDStoreData = {
      ...INITIAL_STORE_DATA,
      ...current,
      venues:
        current.venues.length > 0 ? current.venues : INITIAL_STORE_DATA.venues,
      vendors:
        current.vendors.length > 0
          ? current.vendors
          : INITIAL_STORE_DATA.vendors,
      realWeddings:
        current.realWeddings.length > 0
          ? current.realWeddings
          : INITIAL_STORE_DATA.realWeddings,
      testimonials:
        current.testimonials.length > 0
          ? current.testimonials
          : INITIAL_STORE_DATA.testimonials,
      leads:
        current.leads.length > 0 ? current.leads : INITIAL_STORE_DATA.leads,
      partnerApplications:
        current.partnerApplications.length > 0
          ? current.partnerApplications
          : INITIAL_STORE_DATA.partnerApplications,
      jobOpenings:
        current.jobOpenings.length > 0
          ? current.jobOpenings
          : INITIAL_STORE_DATA.jobOpenings,
      jobApplications:
        current.jobApplications.length > 0
          ? current.jobApplications
          : INITIAL_STORE_DATA.jobApplications,
    };

    const res = await seedInitialDataToSupabase(datasetToSeed);
    setCloudStatus((prev) => ({
      ...prev,
      isSeeding: false,
      lastError: res.ok ? null : res.error || res.summary,
    }));

    if (res.ok) {
      await syncFromSupabase(true);
    }
    return { ok: res.ok, message: res.summary };
  }, [syncFromSupabase]);

  // Initial public cloud hydration on mount (sensitive leads/applications load only after Supabase Auth confirmation)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void withTimeout(
      fetchAllFromSupabase({ includeLeads: false }),
      8000,
      'Initial Supabase hydration'
    )
      .then((res) => {
        if (active) {
          applySupabaseResult(res, false);
        }
      })
      .catch((err) => {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach Supabase during initial hydration.';
        setCloudStatus((prev) => ({
          ...prev,
          connectionState: 'error',
          lastError: message,
        }));
      });
    return () => {
      active = false;
    };
  }, [applySupabaseResult]);

  const syncUrl = useCallback((view: ActiveView) => {
    if (typeof window !== 'undefined') {
      const targetPath = VIEW_TO_PATH[view];
      if (window.location.pathname !== targetPath) {
        try {
          window.history.pushState({ view }, '', targetPath);
        } catch {
          // Ignore pushState restrictions in sandboxed iframes
        }
      }
      scrollWindowToTop();
    }
  }, []);

  const navigateTo = useCallback(
    (view: ActiveView) => {
      setActiveView(view);
      syncUrl(view);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('twd:scroll-top'));
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    },
    [syncUrl]
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const applyShortlistAndNavigate = useCallback(
    (partial: Partial<DirectoryFilters>, explicitView?: ActiveView) => {
      const nextFilters: DirectoryFilters = {
        ...DEFAULT_FILTERS,
        ...partial,
      };
      setFilters(nextFilters);
      const targetView: ActiveView =
        explicitView ??
        (nextFilters.vendorCategory && !nextFilters.venueCategory
          ? 'vendors'
          : 'venues');
      setActiveView(targetView);
      syncUrl(targetView);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('twd:scroll-top'));
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    },
    [syncUrl]
  );

  const startInquiry = useCallback(
    (prefill?: InquiryPrefill) => {
      setInquiryPrefill(prefill ?? null);
      setActiveView('contact');
      syncUrl('contact');
    },
    [syncUrl]
  );

  const clearInquiryPrefill = useCallback(() => {
    setInquiryPrefill(null);
  }, []);

  const openEntityDetail = useCallback(
    (type: 'venue' | 'vendor' | 'real-wedding', id: string) => {
      const targetView: ActiveView =
        type === 'venue'
          ? 'venues'
          : type === 'vendor'
            ? 'vendors'
            : 'real-wedding';
      setFilters(DEFAULT_FILTERS);
      setFocusedEntity({ type, id });
      setActiveView(targetView);
      syncUrl(targetView);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('twd:scroll-top'));
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    },
    [syncUrl]
  );

  const clearFocusedEntity = useCallback(() => {
    setFocusedEntity(null);
  }, []);

  const toggleVenueShortlist = useCallback(
    (id: string) => {
      const activeUser = clientUserRef.current;
      if (isSupabaseConfigured && supabase && !activeUser) {
        const venue = readStoreFromLocalStorage().venues.find(
          (v) => v.id === id
        );
        if (typeof window !== 'undefined') {
          const pending: PendingShortlistPayload = {
            item_type: 'venue',
            item_id: id,
            item_name: venue?.name || 'Luxury Venue',
            item_image:
              venue?.imageUrl ||
              venue?.mediaGallery?.find((m) => m.type === 'image')?.url ||
              null,
            item_location: venue?.location || null,
          };
          window.sessionStorage.setItem(
            PENDING_SHORTLIST_STORAGE_KEY,
            JSON.stringify(pending)
          );
          showToast('Please sign in to shortlist venues & vendors');
          window.location.assign('/my-wedding?auth=shortlist');
        }
        return;
      }

      let wasExisting = false;
      const next = persistData((prev) => {
        wasExisting = prev.shortlistedVenueIds.includes(id);
        return {
          ...prev,
          shortlistedVenueIds: wasExisting
            ? prev.shortlistedVenueIds.filter((item) => item !== id)
            : [...prev.shortlistedVenueIds, id],
        };
      });

      if (supabase && activeUser) {
        const venue = next.venues.find((v) => v.id === id);
        if (wasExisting) {
          void supabase
            .from('client_shortlists')
            .delete()
            .eq('user_id', activeUser.id)
            .eq('item_type', 'venue')
            .eq('item_id', id)
            .then(
              () => null,
              () => null
            );
        } else if (venue) {
          void supabase
            .from('client_shortlists')
            .upsert(
              {
                user_id: activeUser.id,
                item_type: 'venue',
                item_id: id,
                item_name: venue.name,
                item_image:
                  venue.imageUrl ||
                  venue.mediaGallery?.find((m) => m.type === 'image')?.url ||
                  null,
                item_location: venue.location || null,
              },
              { onConflict: 'user_id,item_type,item_id' }
            )
            .then(
              () => null,
              () => null
            );
        }
      }
    },
    [persistData, showToast]
  );

  const toggleVendorShortlist = useCallback(
    (id: string) => {
      const activeUser = clientUserRef.current;
      if (isSupabaseConfigured && supabase && !activeUser) {
        const vendor = readStoreFromLocalStorage().vendors.find(
          (v) => v.id === id
        );
        if (typeof window !== 'undefined') {
          const pending: PendingShortlistPayload = {
            item_type: 'vendor',
            item_id: id,
            item_name: vendor?.name || 'Wedding Artisan',
            item_image:
              vendor?.imageUrl ||
              vendor?.mediaGallery?.find((m) => m.type === 'image')?.url ||
              null,
            item_location: vendor?.location || null,
          };
          window.sessionStorage.setItem(
            PENDING_SHORTLIST_STORAGE_KEY,
            JSON.stringify(pending)
          );
          showToast('Please sign in to shortlist venues & vendors');
          window.location.assign('/my-wedding?auth=shortlist');
        }
        return;
      }

      let wasExisting = false;
      const next = persistData((prev) => {
        wasExisting = prev.shortlistedVendorIds.includes(id);
        return {
          ...prev,
          shortlistedVendorIds: wasExisting
            ? prev.shortlistedVendorIds.filter((item) => item !== id)
            : [...prev.shortlistedVendorIds, id],
        };
      });

      if (supabase && activeUser) {
        const vendor = next.vendors.find((v) => v.id === id);
        if (wasExisting) {
          void supabase
            .from('client_shortlists')
            .delete()
            .eq('user_id', activeUser.id)
            .eq('item_type', 'vendor')
            .eq('item_id', id)
            .then(
              () => null,
              () => null
            );
        } else if (vendor) {
          void supabase
            .from('client_shortlists')
            .upsert(
              {
                user_id: activeUser.id,
                item_type: 'vendor',
                item_id: id,
                item_name: vendor.name,
                item_image:
                  vendor.imageUrl ||
                  vendor.mediaGallery?.find((m) => m.type === 'image')?.url ||
                  null,
                item_location: vendor.location || null,
              },
              { onConflict: 'user_id,item_type,item_id' }
            )
            .then(
              () => null,
              () => null
            );
        }
      }
    },
    [persistData, showToast]
  );

  // VENUES CRUD
  const addVenue = useCallback(
    (venue: Omit<Venue, 'id'>) => {
      const tempId = generateUuid();
      const newVenue: Venue = {
        ...venue,
        id: tempId,
      };
      persistData((prev) => ({
        ...prev,
        venues: [newVenue, ...prev.venues],
      }));
      void insertVenueInSupabase(newVenue).then((r) => {
        const finalId = r.ok && r.id && r.id !== tempId ? r.id : tempId;
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            venues: prev.venues.map((v) =>
              v.id === tempId ? { ...v, id: dbId } : v
            ),
          }));
        }
        reportCloudWrite(r, 'Add venue');
        logAdminAction({
          action: 'CREATE_LISTING',
          entityType: 'Venue',
          entityId: finalId,
          entityName: newVenue.name,
          before: 'None',
          after: `${newVenue.location} · ₹${newVenue.startingPrice}L`,
          summary: `Created Venue: ${newVenue.name} (${newVenue.location})`,
          details: { location: newVenue.location, category: newVenue.category },
        });
      });
    },
    [persistData, reportCloudWrite]
  );

  const updateVenue = useCallback(
    (id: string, patch: Partial<Omit<Venue, 'id'>>) => {
      let prevVenue: Venue | undefined;
      const next = persistData((prev) => {
        prevVenue = prev.venues.find((v) => v.id === id);
        return {
          ...prev,
          venues: prev.venues.map((v) =>
            v.id === id ? { ...v, ...patch } : v
          ),
        };
      });
      const updated = next.venues.find((v) => v.id === id);
      if (updated) {
        void upsertVenueInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update venue')
        );
        const diff = buildPatchDiff(
          prevVenue as unknown as Record<string, unknown> | undefined,
          patch as unknown as Record<string, unknown>
        );
        logAdminAction({
          action: 'UPDATE_LISTING',
          entityType: 'Venue',
          entityId: updated.id,
          entityName: updated.name,
          before: diff.before,
          after: diff.after,
          summary: diff.summary,
          details: { updatedFields: Object.keys(patch) },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteVenue = useCallback(
    (id: string) => {
      let deletedVenue: Venue | undefined;
      persistData((prev) => {
        deletedVenue = prev.venues.find((v) => v.id === id);
        return {
          ...prev,
          venues: prev.venues.filter((v) => v.id !== id),
          shortlistedVenueIds: prev.shortlistedVenueIds.filter((s) => s !== id),
        };
      });
      void deleteVenueInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete venue')
      );
      const deletedName = deletedVenue?.name || id;
      logAdminAction({
        action: 'DELETE_LISTING',
        entityType: 'Venue',
        entityId: id,
        entityName: deletedName,
        before: deletedVenue
          ? `${deletedVenue.name} (${deletedVenue.location})`
          : id,
        after: 'Deleted',
        summary: `Deleted Venue: ${deletedName}`,
      });
    },
    [persistData, reportCloudWrite]
  );

  const toggleVenueFeatured = useCallback(
    (id: string) => {
      const next = persistData((prev) => ({
        ...prev,
        venues: prev.venues.map((v) =>
          v.id === id ? { ...v, featured: !v.featured } : v
        ),
      }));
      const updated = next.venues.find((v) => v.id === id);
      if (updated) {
        void upsertVenueInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Toggle featured venue')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const toggleVenuePublished = useCallback(
    (id: string) => {
      let prevPublished = true;
      const next = persistData((prev) => {
        const match = prev.venues.find((v) => v.id === id);
        if (match) prevPublished = match.isPublished !== false;
        return {
          ...prev,
          venues: prev.venues.map((v) =>
            v.id === id ? { ...v, isPublished: v.isPublished === false } : v
          ),
        };
      });
      const updated = next.venues.find((v) => v.id === id);
      if (updated) {
        const nextPublished = updated.isPublished !== false;
        const fromLabel = prevPublished ? 'Published' : 'Unpublished';
        const toLabel = nextPublished ? 'Published' : 'Unpublished';
        void upsertVenueInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Toggle venue published status')
        );
        logAdminAction({
          action: nextPublished ? 'UPDATE_LISTING' : 'UNPUBLISH_LISTING',
          entityType: 'Venue',
          entityId: updated.id,
          entityName: updated.name,
          before: fromLabel,
          after: toLabel,
          summary: `Visibility: ${fromLabel} → ${toLabel}`,
          details: { isPublished: nextPublished },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  // VENDORS CRUD
  const addVendor = useCallback(
    (vendor: Omit<Vendor, 'id'>) => {
      const tempId = generateUuid();
      const newVendor: Vendor = {
        ...vendor,
        id: tempId,
      };
      persistData((prev) => ({
        ...prev,
        vendors: [newVendor, ...prev.vendors],
      }));
      void insertVendorInSupabase(newVendor).then((r) => {
        const finalId = r.ok && r.id && r.id !== tempId ? r.id : tempId;
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            vendors: prev.vendors.map((v) =>
              v.id === tempId ? { ...v, id: dbId } : v
            ),
          }));
        }
        reportCloudWrite(r, 'Add vendor');
        logAdminAction({
          action: 'CREATE_LISTING',
          entityType: 'Vendor',
          entityId: finalId,
          entityName: newVendor.name,
          before: 'None',
          after: `${newVendor.category} · ${newVendor.location}`,
          summary: `Created Vendor: ${newVendor.name} (${newVendor.category})`,
          details: {
            location: newVendor.location,
            category: newVendor.category,
          },
        });
      });
    },
    [persistData, reportCloudWrite]
  );

  const updateVendor = useCallback(
    (id: string, patch: Partial<Omit<Vendor, 'id'>>) => {
      let prevVendor: Vendor | undefined;
      const next = persistData((prev) => {
        prevVendor = prev.vendors.find((v) => v.id === id);
        return {
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === id ? { ...v, ...patch } : v
          ),
        };
      });
      const updated = next.vendors.find((v) => v.id === id);
      if (updated) {
        void upsertVendorInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update vendor')
        );
        const diff = buildPatchDiff(
          prevVendor as unknown as Record<string, unknown> | undefined,
          patch as unknown as Record<string, unknown>
        );
        logAdminAction({
          action: 'UPDATE_LISTING',
          entityType: 'Vendor',
          entityId: updated.id,
          entityName: updated.name,
          before: diff.before,
          after: diff.after,
          summary: diff.summary,
          details: { updatedFields: Object.keys(patch) },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteVendor = useCallback(
    (id: string) => {
      let deletedVendor: Vendor | undefined;
      persistData((prev) => {
        deletedVendor = prev.vendors.find((v) => v.id === id);
        return {
          ...prev,
          vendors: prev.vendors.filter((v) => v.id !== id),
          shortlistedVendorIds: prev.shortlistedVendorIds.filter((s) => s !== id),
        };
      });
      void deleteVendorInSupabase(id)
        .then((r) => reportCloudWrite(r, 'Delete vendor'))
        .catch((err) =>
          reportCloudWrite(
            {
              ok: false,
              error:
                err instanceof Error
                  ? err.message
                  : 'Failed to delete vendor from Supabase.',
            },
            'Delete vendor'
          )
        );
      const deletedName = deletedVendor?.name || id;
      logAdminAction({
        action: 'DELETE_LISTING',
        entityType: 'Vendor',
        entityId: id,
        entityName: deletedName,
        before: deletedVendor
          ? `${deletedVendor.name} (${deletedVendor.category})`
          : id,
        after: 'Deleted',
        summary: `Deleted Vendor: ${deletedName}`,
      });
    },
    [persistData, reportCloudWrite]
  );

  const toggleVendorFeatured = useCallback(
    (id: string) => {
      const next = persistData((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === id ? { ...v, featured: !v.featured } : v
        ),
      }));
      const updated = next.vendors.find((v) => v.id === id);
      if (updated) {
        void upsertVendorInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Toggle featured vendor')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const toggleVendorPublished = useCallback(
    (id: string) => {
      let prevPublished = true;
      const next = persistData((prev) => {
        const match = prev.vendors.find((v) => v.id === id);
        if (match) prevPublished = match.isPublished !== false;
        return {
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === id ? { ...v, isPublished: v.isPublished === false } : v
          ),
        };
      });
      const updated = next.vendors.find((v) => v.id === id);
      if (updated) {
        const nextPublished = updated.isPublished !== false;
        const fromLabel = prevPublished ? 'Published' : 'Unpublished';
        const toLabel = nextPublished ? 'Published' : 'Unpublished';
        void upsertVendorInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Toggle vendor published status')
        );
        logAdminAction({
          action: nextPublished ? 'UPDATE_LISTING' : 'UNPUBLISH_LISTING',
          entityType: 'Vendor',
          entityId: updated.id,
          entityName: updated.name,
          before: fromLabel,
          after: toLabel,
          summary: `Visibility: ${fromLabel} → ${toLabel}`,
          details: { isPublished: nextPublished },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  // REAL WEDDINGS CRUD (Max 10)
  const addRealWedding = useCallback(
    (story: Omit<RealWedding, 'id'>): boolean => {
      const current = readStoreFromLocalStorage();
      if (current.realWeddings.length >= CMS_LIMITS.REAL_WEDDINGS) {
        showToast(
          `Real Weddings limit reached (${CMS_LIMITS.REAL_WEDDINGS} / ${CMS_LIMITS.REAL_WEDDINGS}). Remove an existing story to publish a new one.`
        );
        return false;
      }
      const tempId = generateUuid();
      const created: RealWedding = {
        ...story,
        id: tempId,
      };
      persistData((prev) => ({
        ...prev,
        realWeddings: [created, ...prev.realWeddings],
      }));
      void insertRealWeddingInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            realWeddings: prev.realWeddings.map((rw) =>
              rw.id === tempId ? { ...rw, id: dbId } : rw
            ),
          }));
        }
        reportCloudWrite(r, 'Add real wedding');
      });
      return true;
    },
    [persistData, reportCloudWrite, showToast]
  );

  const updateRealWedding = useCallback(
    (id: string, patch: Partial<Omit<RealWedding, 'id'>>) => {
      const next = persistData((prev) => ({
        ...prev,
        realWeddings: prev.realWeddings.map((rw) =>
          rw.id === id ? { ...rw, ...patch } : rw
        ),
      }));
      const updated = next.realWeddings.find((rw) => rw.id === id);
      if (updated) {
        void upsertRealWeddingInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update real wedding')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteRealWedding = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        realWeddings: prev.realWeddings.filter((rw) => rw.id !== id),
      }));
      void deleteRealWeddingInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete real wedding')
      );
    },
    [persistData, reportCloudWrite]
  );

  // TESTIMONIALS CRUD (Max 12)
  const addTestimonial = useCallback(
    (item: Omit<ClientTestimonial, 'id'>): boolean => {
      const current = readStoreFromLocalStorage();
      if (current.testimonials.length >= CMS_LIMITS.TESTIMONIALS) {
        showToast(
          `Testimonials limit reached (${CMS_LIMITS.TESTIMONIALS} / ${CMS_LIMITS.TESTIMONIALS}). Delete an existing review to add a new one.`
        );
        return false;
      }
      const tempId = generateUuid();
      const created: ClientTestimonial = {
        ...item,
        id: tempId,
      };
      persistData((prev) => ({
        ...prev,
        testimonials: [created, ...prev.testimonials],
      }));
      void insertTestimonialInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            testimonials: prev.testimonials.map((t) =>
              t.id === tempId ? { ...t, id: dbId } : t
            ),
          }));
        }
        reportCloudWrite(r, 'Add testimonial');
      });
      return true;
    },
    [persistData, reportCloudWrite, showToast]
  );

  const updateTestimonial = useCallback(
    (id: string, patch: Partial<Omit<ClientTestimonial, 'id'>>) => {
      const next = persistData((prev) => ({
        ...prev,
        testimonials: prev.testimonials.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }));
      const updated = next.testimonials.find((t) => t.id === id);
      if (updated) {
        void upsertTestimonialInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update testimonial')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteTestimonial = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        testimonials: prev.testimonials.filter((t) => t.id !== id),
      }));
      void deleteTestimonialInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete testimonial')
      );
    },
    [persistData, reportCloudWrite]
  );

  // WEBSITE MEDIA & CONTENT CMS
  const updateBrandLogo = useCallback(
    (logoDataUrl: string | null, logoFileName: string | null) => {
      const next = persistData((prev) => ({
        ...prev,
        brand: {
          ...prev.brand,
          logoDataUrl,
          logoFileName,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update brand logo')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateBrandSettings = useCallback(
    (patch: Partial<BrandSettings>) => {
      const next = persistData((prev) => ({
        ...prev,
        brand: {
          ...prev.brand,
          ...patch,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update brand concierge settings')
      );
    },
    [persistData, reportCloudWrite]
  );

  const addHeroSlide = useCallback(
    (slide: Omit<HeroSlideItem, 'id'>): boolean => {
      const current = readStoreFromLocalStorage();
      if (current.siteContent.heroSlides.length >= CMS_LIMITS.HERO_SLIDES) {
        showToast(
          `Hero Carousel limit reached (${CMS_LIMITS.HERO_SLIDES} / ${CMS_LIMITS.HERO_SLIDES} Slides Used). Remove a slide to add a new one.`
        );
        return false;
      }
      const next = persistData((prev) => {
        const nextIdx = String(prev.siteContent.heroSlides.length + 1).padStart(
          2,
          '0'
        );
        const created: HeroSlideItem = {
          ...slide,
          indexLabel: slide.indexLabel || nextIdx,
          id: `hero-slide-${Date.now()}`,
        };
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            heroSlides: [...prev.siteContent.heroSlides, created],
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Add hero slide')
      );
      return true;
    },
    [persistData, reportCloudWrite, showToast]
  );

  const updateHeroSlide = useCallback(
    (id: string, patch: Partial<Omit<HeroSlideItem, 'id'>>) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          heroSlides: prev.siteContent.heroSlides.map((s) =>
            s.id === id ? { ...s, ...patch } : s
          ),
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update hero slide')
      );
    },
    [persistData, reportCloudWrite]
  );

  const deleteHeroSlide = useCallback(
    (id: string) => {
      const next = persistData((prev) => {
        const remaining = prev.siteContent.heroSlides.filter(
          (s) => s.id !== id
        );
        const reindexed = (
          remaining.length > 0 ? remaining : INITIAL_SITE_CONTENT.heroSlides
        ).map((s, idx) => ({
          ...s,
          indexLabel: String(idx + 1).padStart(2, '0'),
        }));
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            heroSlides: reindexed,
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Delete hero slide')
      );
    },
    [persistData, reportCloudWrite]
  );

  const addScenographyItem = useCallback(
    (item: Omit<ScenographyItem, 'id'>): boolean => {
      const current = readStoreFromLocalStorage();
      if (
        current.siteContent.scenographyItems.length >=
        CMS_LIMITS.SCENOGRAPHY_ITEMS
      ) {
        showToast(
          `Decor & Scenography limit reached (${CMS_LIMITS.SCENOGRAPHY_ITEMS} / ${CMS_LIMITS.SCENOGRAPHY_ITEMS} Items Used). Remove an item to add a new one.`
        );
        return false;
      }
      const next = persistData((prev) => {
        const count = prev.siteContent.scenographyItems.length;
        const created: ScenographyItem = {
          ...item,
          index: item.index || String(count + 1).padStart(2, '0'),
          spanClass:
            item.spanClass ||
            (count % 2 === 0 ? 'lg:col-span-7' : 'lg:col-span-5'),
          aspectClass:
            item.aspectClass ||
            (count % 2 === 0
              ? 'aspect-[4/3] lg:aspect-[16/10]'
              : 'aspect-[4/3] lg:aspect-[4/3.45]'),
          id: `sceno-${Date.now()}`,
        };
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            scenographyItems: [...prev.siteContent.scenographyItems, created],
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Add decor installation')
      );
      return true;
    },
    [persistData, reportCloudWrite, showToast]
  );

  const updateScenographyItem = useCallback(
    (id: string, patch: Partial<Omit<ScenographyItem, 'id'>>) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          scenographyItems: prev.siteContent.scenographyItems.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          ),
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update decor installation')
      );
    },
    [persistData, reportCloudWrite]
  );

  const deleteScenographyItem = useCallback(
    (id: string) => {
      const next = persistData((prev) => {
        const remaining = prev.siteContent.scenographyItems
          .filter((item) => item.id !== id)
          .map((item, idx) => ({
            ...item,
            index: String(idx + 1).padStart(2, '0'),
          }));
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            scenographyItems: remaining,
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Delete decor installation')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateFounderContent = useCallback(
    (patch: Partial<FounderContent>) => {
      const next = persistData((prev) => {
        const updatedFounder: FounderContent = {
          ...prev.siteContent.founder,
          ...patch,
        };
        const syncedTeam = prev.siteContent.teamMembers.map((member) =>
          member.isFounder
            ? {
                ...member,
                name: updatedFounder.name,
                role: updatedFounder.role,
                photoUrl: updatedFounder.portraitUrl,
              }
            : member
        );
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            founder: updatedFounder,
            teamMembers: syncedTeam,
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update founder profile')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateAtelierShowcase = useCallback(
    (patch: Partial<AtelierShowcaseSettings>) => {
      const next = persistData((prev) => {
        const current =
          prev.siteContent.atelierShowcase || DEFAULT_ATELIER_SHOWCASE;
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            atelierShowcase: {
              ...current,
              ...patch,
            },
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Atelier Showcase')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateSignatureExperiences = useCallback(
    (items: SignatureExperienceItem[]) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          signatureExperiences: items,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Signature Experiences')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateTrendingLocations = useCallback(
    (items: TrendingLocationItem[]) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          trendingLocations: items,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Trending Locations')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateWhyChooseCards = useCallback(
    (items: WhyChooseCardItem[]) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          whyChooseCards: items,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Why Choose Us Cards')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateProcessTimeline = useCallback(
    (lineStyle: TimelineLineStyle, stages: ProcessTimelineStageItem[]) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          timelineLineStyle: lineStyle,
          processStages: stages,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Process Timeline')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateBudgetPricingConfig = useCallback(
    (config: BudgetPricingConfig) => {
      const normalized = normalizeBudgetPricingConfig(config);
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          budgetPricingConfig: normalized,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Budget Pricing Engine')
      );
    },
    [persistData, reportCloudWrite]
  );

  const updateQuizSteps = useCallback(
    (steps: QuizStepItem[]) => {
      const next = persistData((prev) => ({
        ...prev,
        siteContent: {
          ...prev.siteContent,
          quizSteps: steps,
        },
      }));
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update Wedding Quiz Builder')
      );
    },
    [persistData, reportCloudWrite]
  );

  // FOUNDER & TEAM MEMBERS CRUD (Max 4 Members)
  const addTeamMember = useCallback(
    (member: Omit<TeamMember, 'id'>): boolean => {
      const current = readStoreFromLocalStorage();
      if (current.siteContent.teamMembers.length >= CMS_LIMITS.TEAM_MEMBERS) {
        showToast(
          `Team limit reached (${CMS_LIMITS.TEAM_MEMBERS} / ${CMS_LIMITS.TEAM_MEMBERS} Members Used). Remove a member to add someone new.`
        );
        return false;
      }
      const created: TeamMember = {
        ...member,
        id: `team-${Date.now()}`,
      };
      const next = persistData((prev) => {
        const existing = created.isFounder
          ? prev.siteContent.teamMembers.map((m) => ({
              ...m,
              isFounder: false,
            }))
          : prev.siteContent.teamMembers;
        const nextFounder = created.isFounder
          ? {
              ...prev.siteContent.founder,
              name: created.name,
              role: created.role,
              portraitUrl: created.photoUrl,
            }
          : prev.siteContent.founder;
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            founder: nextFounder,
            teamMembers: [...existing, created],
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Add team member')
      );
      return true;
    },
    [persistData, reportCloudWrite, showToast]
  );

  const updateTeamMember = useCallback(
    (id: string, patch: Partial<Omit<TeamMember, 'id'>>) => {
      const next = persistData((prev) => {
        const updatedMembers = prev.siteContent.teamMembers.map((m) => {
          if (m.id === id) {
            return { ...m, ...patch };
          }
          if (patch.isFounder) {
            return { ...m, isFounder: false };
          }
          return m;
        });
        const activeFounderMember = updatedMembers.find((m) => m.isFounder);
        const nextFounder = activeFounderMember
          ? {
              ...prev.siteContent.founder,
              name: activeFounderMember.name,
              role: activeFounderMember.role,
              portraitUrl: activeFounderMember.photoUrl,
            }
          : prev.siteContent.founder;
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            founder: nextFounder,
            teamMembers: updatedMembers,
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Update team member')
      );
    },
    [persistData, reportCloudWrite]
  );

  const deleteTeamMember = useCallback(
    (id: string) => {
      const next = persistData((prev) => {
        if (prev.siteContent.teamMembers.length <= 1) return prev;
        const remaining = prev.siteContent.teamMembers.filter(
          (m) => m.id !== id
        );
        const hasFounder = remaining.some((m) => m.isFounder);
        const normalized = hasFounder
          ? remaining
          : remaining.map((m, idx) =>
              idx === 0 ? { ...m, isFounder: true } : m
            );
        const founderMember = normalized.find((m) => m.isFounder);
        return {
          ...prev,
          siteContent: {
            ...prev.siteContent,
            founder: founderMember
              ? {
                  ...prev.siteContent.founder,
                  name: founderMember.name,
                  role: founderMember.role,
                  portraitUrl: founderMember.photoUrl,
                }
              : prev.siteContent.founder,
            teamMembers: normalized,
          },
        };
      });
      void upsertSiteSettingsInSupabase(next.brand, next.siteContent).then(
        (r) => reportCloudWrite(r, 'Delete team member')
      );
    },
    [persistData, reportCloudWrite]
  );

function triggerLeadEmailAlert(payload: {
  name?: string;
  phone?: string;
  email?: string;
  inquiryType?: string;
  location?: string;
  budgetRange?: string;
  eventDate?: string;
  summary?: string;
}): void {
  if (typeof window === 'undefined') return;
  try {
    void fetch('/api/notify-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // Non-blocking: never fail lead submission on email notification error
  }
}

function triggerGoogleSheetLeadCreateSync(lead: CRMLead): void {
  if (typeof window === 'undefined') return;
  try {
    void fetch('/api/sync-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId: lead.id, lead }),
    }).catch(() => {});
  } catch {
    // Non-blocking: never delay or fail lead creation
  }
}

function triggerGoogleSheetAdminUpdateSync(lead: CRMLead): void {
  if (typeof window === 'undefined') return;
  try {
    void (async () => {
      const sessionRes = supabase
        ? await supabase.auth.getSession().catch(() => null)
        : null;
      const accessToken = sessionRes?.data?.session?.access_token ?? '';
      await fetch('/api/admin/sync-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, mode: 'single', lead }),
      }).catch(() => {});
    })();
  } catch {
    // Non-blocking: never fail admin lead update
  }
}

  // PARTNER APPLICATIONS ONBOARDING & ONE-CLICK PUBLISH
  const addPartnerApplication = useCallback(
    (input: NewPartnerApplicationInput): PartnerApplication => {
      const tempId = generateUuid();
      const created: PartnerApplication = {
        ...input,
        id: tempId,
        status: 'Pending Review',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        partnerApplications: [created, ...prev.partnerApplications],
      }));
      void insertPartnerApplicationInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            partnerApplications: prev.partnerApplications.map((a) =>
              a.id === tempId ? { ...a, id: dbId } : a
            ),
          }));
        }
        if (r.ok) {
          triggerLeadEmailAlert({
            name: `${created.businessName} (${created.ownerName})`,
            phone: created.phone,
            email: created.email,
            inquiryType: `Partner Application (${created.partnerType === 'venue' ? 'Venue' : 'Vendor'})`,
            location: created.location,
            budgetRange:
              created.partnerType === 'venue'
                ? `₹${created.startingPrice} Lakhs`
                : `₹${created.startingPrice.toLocaleString('en-IN')}`,
            summary: `${created.category} · ${created.description}`,
          });
        }
        reportCloudWrite(r, 'Submit partner application');
      });
      return created;
    },
    [persistData, reportCloudWrite]
  );

  const approvePartnerApplication = useCallback(
    (
      id: string,
      adminNote?: string
    ): {
      ok: boolean;
      listingId?: string;
      partnerType?: 'venue' | 'vendor';
      listingName?: string;
    } => {
      const current = readStoreFromLocalStorage();
      const target = current.partnerApplications.find((a) => a.id === id);
      if (!target) return { ok: false };
      if (target.status === 'Approved' && target.publishedListingId) {
        return {
          ok: false,
          listingId: target.publishedListingId,
          partnerType: target.partnerType,
          listingName: target.businessName,
        };
      }

      const nowIso = new Date().toISOString();
      const primaryImage =
        target.coverImageUrl ||
        target.mediaGallery.find((m) => m.type === 'image')?.url ||
        target.logoUrl ||
        (target.partnerType === 'venue'
          ? '/images/hero-destination-palace.jpg'
          : '/images/scenography-mandap.jpg');

      let createdVenue: Venue | null = null;
      let createdVendor: Vendor | null = null;
      let listingId = '';

      if (target.partnerType === 'venue') {
        listingId = generateUuid();
        const safeCategory: VenueCategory =
          target.category?.trim() || VENUE_CATEGORIES[0];

        const minGuests = target.minGuests ?? 100;
        const maxGuests = target.maxGuests ?? Math.max(minGuests, 500);
        const safeThemes: CelebrationTheme[] =
          target.themes && target.themes.length > 0
            ? target.themes
            : ['Royal Heritage', 'Pastel Floral'];

        createdVenue = {
          id: listingId,
          name: target.businessName.trim(),
          category: safeCategory,
          location: target.location,
          guestCapacity:
            target.guestCapacity?.trim() || `${minGuests}–${maxGuests} Guests`,
          minGuests,
          maxGuests,
          startingPrice: Math.max(1, Number(target.startingPrice) || 15),
          rating: 4.9,
          featured: false,
          themes: safeThemes,
          description: target.description.trim(),
          amenities:
            target.specifications.length > 0
              ? target.specifications
              : [
                  'Verified Partner Property',
                  'Dedicated Wedding Concierge',
                  'Bespoke Decor Access',
                ],
          imageUrl: primaryImage,
          brochurePdfUrl: target.venueOnboardingDetails?.brochurePdfUrl,
          mediaGallery: target.mediaGallery,
        };
      } else {
        listingId = generateUuid();
        const safeCategory: VendorCategory =
          target.category?.trim() || VENDOR_CATEGORIES[0];

        createdVendor = {
          id: listingId,
          name: target.businessName.trim(),
          category: safeCategory,
          subCategories:
            target.subCategories.length > 0
              ? target.subCategories
              : [safeCategory],
          location: target.location,
          startingPrice: Math.max(1000, Number(target.startingPrice) || 150000),
          priceUnit: target.priceUnit?.trim() || 'per celebration',
          rating: 4.9,
          experienceYears: 6,
          featured: false,
          description: target.description.trim(),
          specialties:
            target.specifications.length > 0
              ? target.specifications
              : target.subCategories.length > 0
              ? target.subCategories
              : ['Verified Luxury Artisan'],
          portfolioHighlights: [
            `Authorized by ${target.ownerName}`,
            `Verified Partner · ${target.location}`,
          ],
          imageUrl: primaryImage,
          mediaGallery: target.mediaGallery,
        };
      }

      const updatedApplication: PartnerApplication = {
        ...target,
        status: 'Approved',
        reviewedAt: nowIso,
        publishedListingId: listingId,
        adminNote: adminNote?.trim() || target.adminNote,
      };

      persistData((prev) => ({
        ...prev,
        venues: createdVenue ? [createdVenue, ...prev.venues] : prev.venues,
        vendors: createdVendor ? [createdVendor, ...prev.vendors] : prev.vendors,
        partnerApplications: prev.partnerApplications.map((app) =>
          app.id === id ? updatedApplication : app
        ),
      }));

      if (createdVenue) {
        void upsertVenueInSupabase(createdVenue).then((r) =>
          reportCloudWrite(r, 'Publish partner venue')
        );
      }
      if (createdVendor) {
        void upsertVendorInSupabase(createdVendor).then((r) =>
          reportCloudWrite(r, 'Publish partner vendor')
        );
      }
      void updatePartnerApplicationInSupabase(updatedApplication).then((r) =>
        reportCloudWrite(r, 'Approve partner application')
      );

      logAdminAction({
        action: 'APPROVE_PARTNER',
        entityType: 'Partner',
        entityId: id,
        entityName: target.businessName,
        before: target.status,
        after: 'Approved',
        summary: `Partner: ${target.status} → Approved (Published ${target.partnerType})`,
        details: {
          partnerType: target.partnerType,
          publishedListingId: listingId,
        },
      });

      return {
        ok: true,
        listingId,
        partnerType: target.partnerType,
        listingName: target.businessName,
      };
    },
    [persistData, reportCloudWrite]
  );

  const rejectPartnerApplication = useCallback(
    (id: string, adminNote?: string) => {
      let prevStatus = 'Pending Review';
      const next = persistData((prev) => {
        const match = prev.partnerApplications.find((a) => a.id === id);
        if (match?.status) prevStatus = match.status;
        return {
          ...prev,
          partnerApplications: prev.partnerApplications.map((app) =>
            app.id === id
              ? {
                  ...app,
                  status: 'Rejected',
                  reviewedAt: new Date().toISOString(),
                  adminNote: adminNote?.trim() || app.adminNote,
                }
              : app
          ),
        };
      });
      const updated = next.partnerApplications.find((a) => a.id === id);
      if (updated) {
        void updatePartnerApplicationInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Reject partner application')
        );
        logAdminAction({
          action: 'REJECT_PARTNER',
          entityType: 'Partner',
          entityId: id,
          entityName: updated.businessName,
          before: prevStatus,
          after: 'Rejected',
          summary: `Partner: ${prevStatus} → Rejected`,
          details: {
            partnerType: updated.partnerType,
            adminNote: adminNote?.trim() || '',
          },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const deletePartnerApplication = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        partnerApplications: prev.partnerApplications.filter(
          (app) => app.id !== id
        ),
      }));
      void deletePartnerApplicationInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete partner application')
      );
    },
    [persistData, reportCloudWrite]
  );

  // CAREERS & HIRING (JOB OPENINGS + APPLICATIONS)
  const addJobOpening = useCallback(
    (input: NewJobOpeningInput): JobOpening => {
      const tempId = generateUuid();
      const created: JobOpening = {
        ...input,
        id: tempId,
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        jobOpenings: [created, ...(prev.jobOpenings || [])],
      }));
      void insertJobOpeningInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            jobOpenings: (prev.jobOpenings || []).map((j) =>
              j.id === tempId ? { ...j, id: dbId } : j
            ),
          }));
        }
        reportCloudWrite(r, 'Create job opening');
      });
      return created;
    },
    [persistData, reportCloudWrite]
  );

  const updateJobOpening = useCallback(
    (id: string, patch: Partial<Omit<JobOpening, 'id' | 'createdAt'>>) => {
      const next = persistData((prev) => ({
        ...prev,
        jobOpenings: (prev.jobOpenings || []).map((j) =>
          j.id === id ? { ...j, ...patch } : j
        ),
      }));
      const updated = next.jobOpenings.find((j) => j.id === id);
      if (updated) {
        void upsertJobOpeningInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update job opening')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const toggleJobOpeningActive = useCallback(
    (id: string) => {
      const next = persistData((prev) => ({
        ...prev,
        jobOpenings: (prev.jobOpenings || []).map((j) =>
          j.id === id ? { ...j, isActive: !j.isActive } : j
        ),
      }));
      const updated = next.jobOpenings.find((j) => j.id === id);
      if (updated) {
        void upsertJobOpeningInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Toggle job opening status')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteJobOpening = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        jobOpenings: (prev.jobOpenings || []).filter((j) => j.id !== id),
      }));
      void deleteJobOpeningInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete job opening')
      );
    },
    [persistData, reportCloudWrite]
  );

  const addJobApplication = useCallback(
    (input: NewJobApplicationInput): JobApplication => {
      const tempId = generateUuid();
      const created: JobApplication = {
        ...input,
        id: tempId,
        status: 'New',
        hrNotes: '',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        jobApplications: [created, ...(prev.jobApplications || [])],
      }));
      void insertJobApplicationInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            jobApplications: (prev.jobApplications || []).map((a) =>
              a.id === tempId ? { ...a, id: dbId } : a
            ),
          }));
        }
        reportCloudWrite(r, 'Submit job application');
      });
      return created;
    },
    [persistData, reportCloudWrite]
  );

  const updateJobApplicationStatus = useCallback(
    (id: string, status: JobApplicationStatus) => {
      const next = persistData((prev) => ({
        ...prev,
        jobApplications: (prev.jobApplications || []).map((a) =>
          a.id === id ? { ...a, status } : a
        ),
      }));
      const updated = next.jobApplications.find((a) => a.id === id);
      if (updated) {
        void updateJobApplicationInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update applicant status')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const updateJobApplicationNotes = useCallback(
    (id: string, hrNotes: string) => {
      const next = persistData((prev) => ({
        ...prev,
        jobApplications: (prev.jobApplications || []).map((a) =>
          a.id === id ? { ...a, hrNotes } : a
        ),
      }));
      const updated = next.jobApplications.find((a) => a.id === id);
      if (updated) {
        void updateJobApplicationInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Save HR notes')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteJobApplication = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        jobApplications: (prev.jobApplications || []).filter(
          (a) => a.id !== id
        ),
      }));
      void deleteJobApplicationInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete job application')
      );
    },
    [persistData, reportCloudWrite]
  );

  // CRM LEADS
  const addLead = useCallback(
    (lead: NewLeadInput): CRMLead => {
      const tempId = generateUuid();
      const created: CRMLead = {
        ...lead,
        id: tempId,
        source: lead.source ?? inferLeadSource(lead),
        status: 'New Lead',
        createdAt: new Date().toISOString(),
        notes: lead.notes ?? [],
      };
      persistData((prev) => ({
        ...prev,
        leads: [created, ...prev.leads],
      }));
      void insertLeadInSupabase(created).then((r) => {
        if (r.ok && r.id && r.id !== tempId) {
          const dbId = r.id;
          persistData((prev) => ({
            ...prev,
            leads: prev.leads.map((l) =>
              l.id === tempId ? { ...l, id: dbId } : l
            ),
          }));
        }
        if (r.ok) {
          const syncedLead: CRMLead =
            r.id && r.id !== tempId ? { ...created, id: r.id } : created;
          triggerLeadEmailAlert({
            name: created.coupleName,
            phone: created.phone,
            email: created.email,
            inquiryType: created.source,
            location: created.location,
            budgetRange: created.budgetRange,
            eventDate: created.eventDate,
            summary: `${created.interestedIn}\n${created.message}`,
          });
          triggerGoogleSheetLeadCreateSync(syncedLead);
        }
        reportCloudWrite(r, 'Save inquiry');
      });
      return created;
    },
    [persistData, reportCloudWrite]
  );

  const addLeadAsync = useCallback(
    async (lead: NewLeadInput): Promise<AddLeadAsyncResult> => {
      const tempId = generateUuid();
      const created: CRMLead = {
        ...lead,
        id: tempId,
        source: lead.source ?? inferLeadSource(lead),
        status: 'New Lead',
        createdAt: new Date().toISOString(),
        notes: lead.notes ?? [],
      };
      const result = await insertLeadInSupabase(created);
      if (!result.ok) {
        reportCloudWrite(result, 'Save inquiry');
        return {
          ok: false,
          error:
            result.error || 'Unable to save your details. Please try again.',
        };
      }
      const savedLead: CRMLead =
        result.id && result.id !== tempId ? { ...created, id: result.id } : created;
      persistData((prev) => ({
        ...prev,
        leads: [savedLead, ...prev.leads],
      }));
      triggerLeadEmailAlert({
        name: savedLead.coupleName,
        phone: savedLead.phone,
        email: savedLead.email,
        inquiryType: savedLead.source,
        location: savedLead.location,
        budgetRange: savedLead.budgetRange,
        eventDate: savedLead.eventDate,
        summary: `${savedLead.interestedIn}\n${savedLead.message}`,
      });
      triggerGoogleSheetLeadCreateSync(savedLead);
      reportCloudWrite(result, 'Save inquiry');
      return { ok: true, lead: savedLead };
    },
    [persistData, reportCloudWrite]
  );

  const updateLeadStatus = useCallback(
    (id: string, status: LeadStatus) => {
      let prevStatus = 'New Lead';
      const next = persistData((prev) => {
        const match = prev.leads.find((l) => l.id === id);
        if (match?.status) prevStatus = match.status;
        return {
          ...prev,
          leads: prev.leads.map((l) => (l.id === id ? { ...l, status } : l)),
        };
      });
      const updated = next.leads.find((l) => l.id === id);
      if (updated) {
        void updateLeadInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update lead status')
        );
        triggerGoogleSheetAdminUpdateSync(updated);
        logAdminAction({
          action: 'UPDATE_LEAD_STATUS',
          entityType: 'Lead',
          entityId: id,
          entityName: updated.coupleName,
          before: prevStatus,
          after: status,
          summary: `Status: ${prevStatus} → ${status}`,
          details: { status },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const updateLeadDetails = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          CRMLead,
          | 'assignedTo'
          | 'nextFollowUpDate'
          | 'estimatedValueLakhs'
          | 'budgetRange'
        >
      >
    ) => {
      let prevLead: CRMLead | undefined;
      const next = persistData((prev) => {
        prevLead = prev.leads.find((l) => l.id === id);
        return {
          ...prev,
          leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        };
      });
      const updated = next.leads.find((l) => l.id === id);
      if (updated) {
        void updateLeadInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Update lead details')
        );
        triggerGoogleSheetAdminUpdateSync(updated);
        const diff = buildPatchDiff(
          prevLead as unknown as Record<string, unknown> | undefined,
          patch as unknown as Record<string, unknown>
        );
        logAdminAction({
          action: 'UPDATE_LEAD_NOTE',
          entityType: 'Lead',
          entityId: id,
          entityName: updated.coupleName,
          before: diff.before,
          after: diff.after,
          summary: diff.summary,
          details: { patchedFields: Object.keys(patch) },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const addLeadNote = useCallback(
    (leadId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      let prevLatestNote = '';
      const next = persistData((prev) => {
        const match = prev.leads.find((l) => l.id === leadId);
        prevLatestNote = match?.notes?.[0]?.text ?? '';
        return {
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  notes: [
                    {
                      id: `note-${Date.now()}`,
                      text: trimmed,
                      createdAt: new Date().toISOString(),
                    },
                    ...(l.notes || []),
                  ],
                }
              : l
          ),
        };
      });
      const updated = next.leads.find((l) => l.id === leadId);
      if (updated) {
        void updateLeadInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Add lead note')
        );
        triggerGoogleSheetAdminUpdateSync(updated);
        const snippet =
          trimmed.length > 75 ? `${trimmed.slice(0, 72)}...` : trimmed;
        logAdminAction({
          action: 'UPDATE_LEAD_NOTE',
          entityType: 'Lead',
          entityId: leadId,
          entityName: updated.coupleName,
          before: prevLatestNote || 'None',
          after: snippet,
          summary: `Note added: "${snippet}"`,
          details: { note: trimmed },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteLeadNote = useCallback(
    (leadId: string, noteId: string) => {
      let deletedNoteText = '';
      const next = persistData((prev) => {
        const match = prev.leads.find((l) => l.id === leadId);
        deletedNoteText =
          match?.notes?.find((n) => n.id === noteId)?.text ?? '';
        return {
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  notes: (l.notes || []).filter((n) => n.id !== noteId),
                }
              : l
          ),
        };
      });
      const updated = next.leads.find((l) => l.id === leadId);
      if (updated) {
        void updateLeadInSupabase(updated).then((r) =>
          reportCloudWrite(r, 'Delete lead note')
        );
        triggerGoogleSheetAdminUpdateSync(updated);
        const snippet =
          deletedNoteText.length > 65
            ? `${deletedNoteText.slice(0, 62)}...`
            : deletedNoteText || 'Note';
        logAdminAction({
          action: 'UPDATE_LEAD_NOTE',
          entityType: 'Lead',
          entityId: leadId,
          entityName: updated.coupleName,
          before: snippet,
          after: 'Removed',
          summary: `Removed note: "${snippet}"`,
          details: { deletedNoteId: noteId },
        });
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteLead = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
      }));
      void deleteLeadInSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete lead')
      );
    },
    [persistData, reportCloudWrite]
  );

  const catalogCategories = useMemo<CatalogCategory[]>(() => {
    const raw =
      Array.isArray(data.catalogCategories) && data.catalogCategories.length > 0
        ? data.catalogCategories
        : DEFAULT_CATALOG_CATEGORIES;
    return [...raw].sort(
      (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
    );
  }, [data.catalogCategories]);

  const venueCategories = useMemo<string[]>(() => {
    const active = catalogCategories
      .filter((c) => c.type === 'venue' && c.isActive)
      .map((c) => c.name);
    return active.length > 0 ? active : [...VENUE_CATEGORIES];
  }, [catalogCategories]);

  const vendorCategories = useMemo<string[]>(() => {
    const active = catalogCategories
      .filter((c) => c.type === 'vendor' && c.isActive)
      .map((c) => c.name);
    return active.length > 0 ? active : [...VENDOR_CATEGORIES];
  }, [catalogCategories]);

  const addCatalogCategory = useCallback(
    (input: {
      type: CatalogCategoryType;
      name: string;
      displayOrder?: number;
    }): CatalogCategory | null => {
      const cleanName = input.name.trim();
      if (!cleanName) return null;
      const slug = slugifyCategoryName(cleanName) || `category-${Date.now()}`;
      const existingOfType = catalogCategories.filter(
        (c) => c.type === input.type
      );
      if (
        existingOfType.some(
          (c) =>
            c.slug === slug || c.name.toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        showToast('A category with that name already exists.');
        return null;
      }

      const maxOrder = existingOfType.reduce(
        (max, c) => Math.max(max, c.displayOrder),
        0
      );
      const id = generateUuid();
      const newCategory: CatalogCategory = {
        id,
        type: input.type,
        name: cleanName,
        slug,
        displayOrder:
          typeof input.displayOrder === 'number' &&
          Number.isFinite(input.displayOrder)
            ? input.displayOrder
            : maxOrder + 1,
        isActive: true,
        createdAt: new Date().toISOString(),
      };

      persistData((prev) => {
        const current =
          Array.isArray(prev.catalogCategories) &&
          prev.catalogCategories.length > 0
            ? prev.catalogCategories
            : DEFAULT_CATALOG_CATEGORIES;
        return {
          ...prev,
          catalogCategories: [...current, newCategory],
        };
      });

      void insertCatalogCategoryInSupabase(newCategory).then((r) => {
        if (r.ok && r.id && r.id !== id) {
          persistData((prev) => ({
            ...prev,
            catalogCategories: (prev.catalogCategories ?? []).map((c) =>
              c.id === id ? { ...c, id: r.id! } : c
            ),
          }));
        }
        reportCloudWrite(r, 'Create category');
      });

      return newCategory;
    },
    [catalogCategories, persistData, reportCloudWrite, showToast]
  );

  const updateCatalogCategory = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<CatalogCategory, 'name' | 'slug' | 'displayOrder' | 'isActive'>
      >
    ) => {
      let updatedCategory: CatalogCategory | null = null;
      persistData((prev) => {
        const current =
          Array.isArray(prev.catalogCategories) &&
          prev.catalogCategories.length > 0
            ? prev.catalogCategories
            : DEFAULT_CATALOG_CATEGORIES;
        return {
          ...prev,
          catalogCategories: current.map((c) => {
            if (c.id !== id) return c;
            const nextName =
              typeof patch.name === 'string' ? patch.name.trim() : c.name;
            updatedCategory = {
              ...c,
              ...patch,
              name: nextName || c.name,
              slug:
                patch.slug ??
                (typeof patch.name === 'string' && patch.name.trim()
                  ? slugifyCategoryName(patch.name)
                  : c.slug),
            };
            return updatedCategory;
          }),
        };
      });
      if (updatedCategory) {
        void upsertCatalogCategoryInSupabase(updatedCategory).then((r) =>
          reportCloudWrite(r, 'Update category')
        );
      }
    },
    [persistData, reportCloudWrite]
  );

  const deleteCatalogCategory = useCallback(
    (id: string) => {
      persistData((prev) => {
        const current =
          Array.isArray(prev.catalogCategories) &&
          prev.catalogCategories.length > 0
            ? prev.catalogCategories
            : DEFAULT_CATALOG_CATEGORIES;
        return {
          ...prev,
          catalogCategories: current.filter((c) => c.id !== id),
        };
      });
      void deleteCatalogCategoryFromSupabase(id).then((r) =>
        reportCloudWrite(r, 'Delete category')
      );
    },
    [persistData, reportCloudWrite]
  );

  const resetToDefaultData = useCallback(
    (preserveBrand = true) => {
      setStorageWarning(null);
      persistData((prev) => ({
        ...INITIAL_STORE_DATA,
        brand: preserveBrand ? prev.brand : INITIAL_STORE_DATA.brand,
      }));
    },
    [persistData]
  );

  return (
    <TWDDataContext.Provider
      value={{
        data,
        isHydrated,
        clientUser,
        signOutClient,
        cloudStatus,
        syncFromSupabase,
        seedSupabaseWithCurrentData,
        storageWarning,
        clearStorageWarning,
        globalToast,
        showToast,
        dismissToast,
        activeView,
        navigateTo,
        filters,
        setFilters,
        resetFilters,
        applyShortlistAndNavigate,
        inquiryPrefill,
        startInquiry,
        clearInquiryPrefill,
        focusedEntity,
        openEntityDetail,
        clearFocusedEntity,
        toggleVenueShortlist,
        toggleVendorShortlist,
        addVenue,
        updateVenue,
        deleteVenue,
        toggleVenueFeatured,
        toggleVenuePublished,
        addVendor,
        updateVendor,
        deleteVendor,
        toggleVendorFeatured,
        toggleVendorPublished,
        addRealWedding,
        updateRealWedding,
        deleteRealWedding,
        addTestimonial,
        updateTestimonial,
        deleteTestimonial,
        updateBrandLogo,
        updateBrandSettings,
        addHeroSlide,
        updateHeroSlide,
        deleteHeroSlide,
        addScenographyItem,
        updateScenographyItem,
        deleteScenographyItem,
        updateFounderContent,
        updateAtelierShowcase,
        updateSignatureExperiences,
        updateTrendingLocations,
        updateWhyChooseCards,
        updateProcessTimeline,
        updateBudgetPricingConfig,
        updateQuizSteps,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember,
        addPartnerApplication,
        approvePartnerApplication,
        rejectPartnerApplication,
        deletePartnerApplication,
        addJobOpening,
        updateJobOpening,
        toggleJobOpeningActive,
        deleteJobOpening,
        addJobApplication,
        updateJobApplicationStatus,
        updateJobApplicationNotes,
        deleteJobApplication,
        addLead,
        addLeadAsync,
        updateLeadStatus,
        updateLeadDetails,
        addLeadNote,
        deleteLeadNote,
        deleteLead,
        catalogCategories,
        venueCategories,
        vendorCategories,
        addCatalogCategory,
        updateCatalogCategory,
        deleteCatalogCategory,
        resetToDefaultData,
      }}
    >
      {children}
    </TWDDataContext.Provider>
  );
}

export function useTWDData() {
  const ctx = useContext(TWDDataContext);
  if (!ctx) {
    throw new Error('useTWDData must be used within a TWDDataProvider');
  }
  return ctx;
}
