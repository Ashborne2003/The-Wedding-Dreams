export const LOCATIONS = [
  'Delhi NCR',
  'Chattarpur Delhi',
  'Bandh Road Chhatarpur Delhi',
  'Sonha Road Gurgaon',
  'Gurugram Delhi NCR',
  'Aerocity Delhi',
  'Dwarka Delhi',
  'Dwarka Link Road Delhi',
  'South Delhi',
  'Church Road Delhi',
  'MG Road Delhi NCR',
  'NH-48 Delhi Jaipur Highway',
  'Jim Corbett Uttarakhand',
  'Mussoorie Uttarakhand',
  'Rishikesh Uttarakhand',
  'Tehri Garhwal Uttarakhand',
  'Naukuchiatal Kumaon Uttarakhand',
  'Mukteshwar Kumaon Uttarakhand',
  'Jaipur Rajasthan',
  'Udaipur Rajasthan',
  'Jodhpur Rajasthan',
  'Neemrana Rajasthan',
] as const;

export type LocationName = (typeof LOCATIONS)[number] | (string & {});

export const VENUE_CATEGORIES = [
  'Luxury Wedding farmhouses',
  'Luxury Wedding Lawns',
  'Luxury Private Villas for Weddings',
  'Luxury Wedding resorts',
  'luxury 5 star hotels wedding banquet',
  'LuxuryDestination Wedding venues',
  'Luxury Banquet halls',
  'Small party halls',
] as const;

export type VenueCategory = (typeof VENUE_CATEGORIES)[number] | (string & {});

export const VENDOR_SUBCATEGORIES = {
  Decorator: [
    'Wedding',
    'Haldi / Mehndi',
    'Cocktail / Ring Ceremony',
    'Theme Décor',
    'House Décor',
  ],
  Caterer: [
    'Special Live Counters',
    'Mithai Counter',
    'Dry Catering',
    'Ice / Mineral Water Supplier',
    'Service Staff Provider',
  ],
  Entertainment: [
    'DJ Setup / Artist',
    'LED Screen',
    'Live Band',
    'Singer',
    'Dhol Players',
    'Emcee / Anchor',
    'Choreographer',
    'Sound Engineer',
    'Artist Management Agency',
    'Celebrity Booking Agency',
    'Special Acts: SFXs',
    'Fire Dancers',
    'LED Performers',
    'Bhangra Troupe',
    'Folk Performers',
    'Bridal Entry Performers',
    'Barat Theme Performers',
    'International Artists',
  ],
  'Photography & Media': [
    'Photographer',
    'Cinematographer',
    'Drone Operator',
    'Candid Team',
    'Pre-Wedding Shoot Team',
    'Reel Creator',
    'Same Day Edit Team',
    'Album Designer',
    'Teaser Editor',
    'Documentary Film Editor',
  ],
  'Bridal & Groom Services': [
    'Makeup Artist',
    'Hair Stylist',
    'Mehendi Artist',
    'Nail Technician',
    'Draping Artist',
    'Stylist',
    'Jewellery Rental',
    'Flower Jewellery',
    'Kalire Vendor',
    'Groom Stylist',
    'Safa Tying Expert',
    'Groom Makeup',
    'Sehra Vendor',
  ],
  'Invites & Stationery': [
    'Invitation Designer',
    'Printer',
    'E-Invite Designer',
    'Gift Box Vendor',
    'Hamper Curator',
    'Return Gift Supplier',
    'Packaging Vendor',
    'Calligrapher',
    'Wax Seal Supplier',
    'Welcome / Thank You Notes',
    'Tags / Key Jackets',
  ],
  'Logistics & Guest Management': [
    'Guest Pickup Cars',
    'Luxury Car Rental',
    'Bus Rental',
    'Valet Service',
    'Parking Management Team',
    'Hotel Booking Coordinator',
    'Room Hampers Supplier',
    'Welcome Desk Staff',
    'Airport Pickup Coordination',
    'Guest RSVP Manager',
  ],
  'Ceremony Specific Vendors': [
    'Pandit / Priest',
    'Pooja Samagri Supplier',
    'Hawan Kund Provider',
    'Palki / Doli Vendor',
    'Kalash & Ceremonial Props',
  ],
  'Security & Compliance': [
    'Security Agency',
    'Bouncers',
    'Police Permissions',
    'Event License',
    'Fire Safety Team',
    'Ambulance on Standby',
  ],
  'Tech & Production': [
    'Wi-Fi Setup',
    'Live Streaming Team',
    'LED Screen Operators',
    'Sound Console',
    'Backup Microphones',
    'Walkie-Talkies for Team',
  ],
  'Specialty / Luxury Add-Ons': [
    'Fireworks Vendor',
    'Helicopter Entry',
    'Cake Vendor',
    'Vintage Car Rental',
    'Pet Handler',
    'Wedding Content Creator',
    '360 Booth',
    'Slow Motion Booth',
    'Tattoo Artist',
    'Tarot Reader / Fun Zones',
  ],
  'Bar / Molecular Bar': [
    'Mixologists',
    'Molecular Cocktails',
    'Luxury Bar Setup',
    'Bartenders',
    'Flair Bartending',
  ],
  'Liquor License': [
    'Temporary Event Liquor Permit',
    'Excise Compliance',
    'Legal Liaison',
  ],
  'Backend Planning Essentials': [
    'Fabricator',
    'Carpenter',
    'Electrician on Standby',
    'Plumber',
    'Runner Boys',
    'Backup Manpower',
    'Water Tanker Supplier',
    'Diesel Supplier',
    'Genset',
    'Event Insurance Provider',
  ],
} as const;

export const VENDOR_CATEGORIES = [
  'Decorator',
  'Caterer',
  'Entertainment',
  'Photography & Media',
  'Bridal & Groom Services',
  'Invites & Stationery',
  'Logistics & Guest Management',
  'Ceremony Specific Vendors',
  'Security & Compliance',
  'Tech & Production',
  'Specialty / Luxury Add-Ons',
  'Bar / Molecular Bar',
  'Liquor License',
  'Backend Planning Essentials',
] as const;

export type VendorCategory = (typeof VENDOR_CATEGORIES)[number] | (string & {});

export type CatalogCategoryType = 'venue' | 'vendor';

export interface CatalogCategory {
  id: string;
  type: CatalogCategoryType;
  name: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

export function slugifyCategoryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const DEFAULT_CATALOG_CATEGORIES: CatalogCategory[] = [
  ...VENUE_CATEGORIES.map((name, idx) => ({
    id: `cat-venue-${idx + 1}`,
    type: 'venue' as const,
    name,
    slug: slugifyCategoryName(name),
    displayOrder: idx + 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
  ...VENDOR_CATEGORIES.map((name, idx) => ({
    id: `cat-vendor-${idx + 1}`,
    type: 'vendor' as const,
    name,
    slug: slugifyCategoryName(name),
    displayOrder: idx + 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
];

export const GUEST_COUNT_OPTIONS = [
  'Under 100',
  '100–300',
  '300–700',
  '700+',
] as const;

export type GuestCountOption = (typeof GUEST_COUNT_OPTIONS)[number];

export const CELEBRATION_THEMES = [
  'Royal Heritage',
  'Pastel Floral',
  'Modern Minimal',
  'Sufi Night',
  'Destination Beach/Hills',
] as const;

export type CelebrationTheme = (typeof CELEBRATION_THEMES)[number] | (string & {});

export type ActiveView =
  | 'home'
  | 'venues'
  | 'vendors'
  | 'real-wedding'
  | 'partner'
  | 'careers'
  | 'contact'
  | 'admin';

export const CMS_LIMITS = {
  HERO_SLIDES: 6,
  SCENOGRAPHY_ITEMS: 10,
  REAL_WEDDINGS: 10,
  TESTIMONIALS: 12,
  TEAM_MEMBERS: 4,
} as const;

export interface MediaGalleryItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  mobileUrl?: string;
  posterUrl?: string;
  caption?: string;
  fileName?: string;
  sizeBytes?: number;
  durationSec?: number;
  publicId?: string;
}

export interface Venue {
  id: string;
  name: string;
  category: VenueCategory;
  location: LocationName;
  guestCapacity: string;
  minGuests: number;
  maxGuests: number;
  startingPrice: number; // in ₹ Lakhs
  rating: number;
  featured: boolean;
  isPublished?: boolean;
  themes: CelebrationTheme[];
  description: string;
  amenities: string[];
  imageUrl: string;
  imageFocus?: string;
  brochurePdfUrl?: string;
  mediaGallery?: MediaGalleryItem[];
}

export interface Vendor {
  id: string;
  name: string;
  category: VendorCategory;
  subCategories: string[];
  location: LocationName;
  startingPrice: number; // in ₹
  priceUnit: string;
  rating: number;
  experienceYears: number;
  featured: boolean;
  isPublished?: boolean;
  description: string;
  specialties: string[];
  portfolioHighlights: string[];
  imageUrl: string;
  mediaGallery?: MediaGalleryItem[];
}

export interface RealWedding {
  id: string;
  couple: string;
  title: string;
  location: LocationName;
  venueName: string;
  guestCount: string;
  theme: CelebrationTheme;
  season: string;
  investmentTier: string;
  summary: string;
  story: string[];
  highlights: string[];
  coverImage: string;
  galleryImages: string[];
  mediaGallery?: MediaGalleryItem[];
  isPublished?: boolean;
}

export const LEAD_STAGES = [
  'New Lead',
  'Contacted',
  'Site Visit Done',
  'Proposal Sent',
  'Booked',
  'Lost',
] as const;

export type LeadStatus = (typeof LEAD_STAGES)[number];

export const LEAD_SOURCES = [
  'Contact',
  'Budget Calculator',
  'Wedding Quiz',
  'Venue',
  'Vendor',
  'Proposal PDF Download',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export interface LeadBudgetAllocationItem {
  label: string;
  sharePercent: number;
  amountLakhs: number;
}

export interface LeadQuizResponses {
  eventTypes: string[];
  theme: string;
  venueCategory: string;
  location: string;
  guestCount: string;
  budgetTier: string;
  servicesNeeded: string[];
  personaTitle: string;
}

export interface LeadNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface CRMLead {
  id: string;
  coupleName: string;
  email: string;
  phone: string;
  eventDate: string;
  location: string;
  guestCount: string;
  theme: string;
  budgetRange: string;
  estimatedValueLakhs?: number;
  interestedIn: string;
  source: LeadSource;
  message: string;
  status: LeadStatus;
  createdAt: string;
  assignedTo?: string;
  nextFollowUpDate?: string;
  notes?: LeadNote[];
  budgetBreakdown?: LeadBudgetAllocationItem[];
  quizResponses?: LeadQuizResponses;
}

export interface ClientTestimonial {
  id: string;
  coupleName: string;
  weddingLocation: string;
  weddingType: string;
  rating: number;
  quote: string;
  photoUrl: string;
}

export interface FooterSocialLink {
  platform: 'instagram' | 'youtube' | 'linkedin' | 'facebook';
  label: string;
  url: string;
}

export interface FooterDestinationLink {
  label: string;
  location: string;
}

export interface BrandSettings {
  logoDataUrl: string | null;
  logoFileName: string | null;
  companyName: string;
  tagline: string;
  primaryPhone?: string;
  secondaryPhone?: string;
  whatsappNumber?: string;
  conciergeEmail?: string;
  footerBio?: string;
  officeAddress?: string;
  businessTimings?: string;
  socialLinks?: FooterSocialLink[];
  signatureDestinations?: FooterDestinationLink[];
}

export interface HeroSlideItem {
  id: string;
  indexLabel: string;
  category: string;
  subtitle: string;
  locationNote: string;
  videoUrl: string;
  mobileVideoUrl?: string;
  posterUrl: string;
  defaultTheme: string;
  videoSizeBytes?: number;
  videoDurationSec?: number;
  videoFileName?: string;
  videoPublicId?: string;
}

export interface ScenographyItem {
  id: string;
  index: string;
  title: string;
  discipline: string;
  region: string;
  spanClass: string;
  aspectClass: string;
  imageUrl: string;
  summary: string;
  engineeringNote: string;
  materials: string[];
  themeSuggestion: string;
  mediaGallery?: MediaGalleryItem[];
}

export interface FounderContent {
  name: string;
  role: string;
  kicker: string;
  headlinePrimary: string;
  headlineItalic: string;
  regionsLabel: string;
  statWeddings: string;
  statDestinations: string;
  statYears: string;
  partnerNote: string;
  portraitUrl: string;
  bioParagraphs: string[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  description: string;
  photoUrl: string;
  isFounder?: boolean;
}

export type PartnerType = 'venue' | 'vendor';

export const PARTNER_APPLICATION_STATUSES = [
  'Pending Review',
  'Approved',
  'Rejected',
] as const;

export type PartnerApplicationStatus =
  (typeof PARTNER_APPLICATION_STATUSES)[number];

export interface VenueOnboardingDetails {
  categories: string[];
  address: string;
  googleMapsLink?: string;
  contactDesignation: string;
  socialOrWebsiteLink?: string;
  eventSpaces: string[];
  roomInventory: string;
  perPlatePriceRange: string;
  cateringPolicy: string;
  decorAndAlcoholPolicies: string[];
  parkingAndValet: string[];
  brochurePdfUrl?: string;
  brochureFileName?: string;
  tc_accepted: boolean;
  signed_by: string;
  signed_at: string;
}

export interface VendorOnboardingDetails {
  primaryCategories: string[];
  subcategories: string[];
  serviceable_cities: string[];
  address: string;
  priceRange: string;
  package_note?: string;
  designation: string;
  portfolioLink?: string;
  tc_accepted: boolean;
  signed_by: string;
  signed_at: string;
}

export interface PartnerApplication {
  id: string;
  partnerType: PartnerType;
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  category: string;
  location: LocationName;
  startingPrice: number; // ₹ Lakhs for Venue, ₹ for Vendor
  priceUnit?: string;
  guestCapacity?: string;
  minGuests?: number;
  maxGuests?: number;
  subCategories: string[];
  specifications: string[];
  themes?: CelebrationTheme[];
  description: string;
  logoUrl: string;
  coverImageUrl: string;
  mediaGallery: MediaGalleryItem[];
  venueOnboardingDetails?: VenueOnboardingDetails;
  vendorOnboardingDetails?: VendorOnboardingDetails;
  verification_proof_url?: string;
  verification_proof_name?: string;
  consentAccepted: boolean;
  digitalSignature: string;
  signedAt: string;
  status: PartnerApplicationStatus;
  adminNote?: string;
  publishedListingId?: string;
  createdAt: string;
  reviewedAt?: string;
}

export const JOB_DEPARTMENTS = [
  'Wedding Planning & Production',
  'Scenography & 3D Decor',
  'Hospitality & Guest Relations',
  'Brand, Content & Media',
  'Partnerships & Venue Curation',
  'Operations & Logistics',
] as const;

export type JobDepartment = (typeof JOB_DEPARTMENTS)[number];

export const JOB_EMPLOYMENT_TYPES = [
  'Full-Time',
  'Hybrid Full-Time',
  'Contract / Seasonal',
  'Internship / Fellowship',
] as const;

export type JobEmploymentType = (typeof JOB_EMPLOYMENT_TYPES)[number];

export const JOB_APPLICATION_STATUSES = [
  'New',
  'Shortlisted',
  'Interview',
  'Hired',
  'Rejected',
] as const;

export type JobApplicationStatus = (typeof JOB_APPLICATION_STATUSES)[number];

export interface JobOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  experience: string;
  description: string;
  responsibilities: string[];
  isActive: boolean;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  portfolioUrl?: string;
  coverNote: string;
  resumeUrl: string;
  resumeFileName: string;
  resumeSizeBytes?: number;
  status: JobApplicationStatus;
  hrNotes?: string;
  createdAt: string;
}

export interface AtelierShowcaseSettings {
  mediaType: 'image' | 'video';
  mediaUrl: string;
  posterUrl?: string;
  initialTitle: string;
  overlayHeading: string;
  overlayDescription: string;
}

export interface SignatureExperienceItem {
  id: string;
  label: string;
  subtitle: string;
  link: string;
  image: string;
}

export interface TrendingLocationItem {
  id: string;
  label: string;
  meta: string;
  locationQuery: string;
  image: string;
}

export interface WhyChooseCardItem {
  id: string;
  index: string;
  stat: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

export type TimelineLineStyle =
  | 'royal-thread'
  | 'minimal-gold'
  | 'dotted-heritage'
  | 'glowing-track';

export type ProcessStageMediaType = 'none' | 'image' | 'video';

export interface ProcessTimelineStageItem {
  id: string;
  number: string;
  badge?: string;
  title: string;
  description: string;
  deliverable: string;
  mediaType: ProcessStageMediaType;
  mediaUrl?: string;
}

export type QuizSelectionMode = 'single' | 'multiple';

export interface QuizOptionItem {
  id: string;
  label: string;
  description: string;
  imageUrl?: string;
  tag?: string;
  weight?: number;
  personaTitle?: string;
  personaCopy?: string;
  personaSuffix?: string;
  eventsList?: string[];
  vendorCategories?: string[];
  maxVenueLakhs?: number;
}

export interface QuizStepItem {
  id: string;
  tabLabel: string;
  questionTitle: string;
  questionSubtitle: string;
  selectionMode: QuizSelectionMode;
  options: QuizOptionItem[];
}

import type { BudgetPricingConfig } from '@/lib/budgetPricingConfig';

export interface SiteContent {
  heroSlides: HeroSlideItem[];
  scenographyItems: ScenographyItem[];
  founder: FounderContent;
  teamMembers: TeamMember[];
  atelierShowcase?: AtelierShowcaseSettings;
  signatureExperiences?: SignatureExperienceItem[];
  trendingLocations?: TrendingLocationItem[];
  whyChooseCards?: WhyChooseCardItem[];
  timelineLineStyle?: TimelineLineStyle;
  processStages?: ProcessTimelineStageItem[];
  budgetPricingConfig?: BudgetPricingConfig;
  quizSteps?: QuizStepItem[];
}

export interface TWDStoreData {
  version: string;
  schemaRevision?: number;
  venues: Venue[];
  vendors: Vendor[];
  realWeddings: RealWedding[];
  testimonials: ClientTestimonial[];
  leads: CRMLead[];
  partnerApplications: PartnerApplication[];
  jobOpenings: JobOpening[];
  jobApplications: JobApplication[];
  catalogCategories?: CatalogCategory[];
  brand: BrandSettings;
  siteContent: SiteContent;
  shortlistedVenueIds: string[];
  shortlistedVendorIds: string[];
}

export type DirectorySortOption =
  | 'relevance'
  | 'popular'
  | 'newest'
  | 'price-desc'
  | 'price-asc';

export interface DirectoryFilters {
  location: string;
  venueCategory: string;
  vendorCategory: string;
  vendorSubCategory: string;
  guestCount: string;
  theme: string;
  budgetRange: string;
  sortBy: DirectorySortOption;
  searchQuery: string;
  featuredOnly: boolean;
  shortlistedOnly: boolean;
}

export interface InquiryPrefill {
  interestedIn?: string;
  location?: string;
  theme?: string;
  guestCount?: string;
}
