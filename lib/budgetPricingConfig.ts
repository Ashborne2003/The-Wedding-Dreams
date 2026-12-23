import { LOCATIONS } from '@/lib/twd-types';

export interface BudgetDestinationRule {
  id: string;
  label: string;
  multiplier: number;
  baseVenueOffsetLakhs?: number;
}

export interface BudgetVenueTypeRule {
  id: string;
  label: string;
  baseNightLakhs: number;
  stayPerGuestNightINR: number;
  multiplier: number;
}

export interface BudgetSeasonRule {
  id: string;
  label: string;
  modifierPercent: number;
}

export interface BudgetDecorTierRule {
  id: string;
  label: string;
  multiplier: number;
}

export interface BudgetFunctionRule {
  id: string;
  label: string;
  decorLakhs: number;
  cateringPerGuestINR: number;
}

export interface BudgetVendorPricing {
  decorUnselectedFactor: number;
  cateringUnselectedFactor: number;
  cinemaBaseLakhs: number;
  cinemaPerFunctionLakhs: number;
  entertainmentBaseLakhs: number;
  entertainmentSangeetLakhs: number;
  entertainmentReceptionLakhs: number;
  entertainmentPerFunctionLakhs: number;
  makeupBaseLakhs: number;
  hospitalityBaseLakhs: number;
  hospitalityPerGuestNightINR: number;
  hospitalityFallbackLakhs: number;
}

export interface BudgetCategorySplitWeights {
  venueStay: number;
  decor: number;
  catering: number;
  cinema: number;
  entertainment: number;
  hospitality: number;
}

export interface BudgetPricingConfig {
  destinations: BudgetDestinationRule[];
  venueTypes: BudgetVenueTypeRule[];
  seasons: BudgetSeasonRule[];
  decorTiers: BudgetDecorTierRule[];
  functions: BudgetFunctionRule[];
  vendors: BudgetVendorPricing;
  categorySplitWeights: BudgetCategorySplitWeights;
  contingencyPercent: number;
}

function getDefaultLocationMultiplier(location: string): number {
  const lower = location.toLowerCase();
  if (
    lower.includes('udaipur') ||
    lower.includes('jodhpur') ||
    lower.includes('jaipur') ||
    lower.includes('neemrana')
  ) {
    return 1.15;
  }
  if (
    lower.includes('mussoorie') ||
    lower.includes('corbett') ||
    lower.includes('rishikesh') ||
    lower.includes('tehri') ||
    lower.includes('naukuchiatal') ||
    lower.includes('mukteshwar')
  ) {
    return 1.08;
  }
  if (
    lower.includes('aerocity') ||
    lower.includes('south delhi') ||
    lower.includes('chattarpur') ||
    lower.includes('chhatarpur')
  ) {
    return 1.05;
  }
  return 0.95;
}

export const DEFAULT_BUDGET_CONFIG: BudgetPricingConfig = {
  destinations: LOCATIONS.map((loc) => ({
    id: loc,
    label: loc,
    multiplier: getDefaultLocationMultiplier(loc),
    baseVenueOffsetLakhs: 0,
  })),
  venueTypes: [
    {
      id: 'Heritage Palace',
      label: 'Heritage Palace',
      baseNightLakhs: 7.0,
      stayPerGuestNightINR: 3200,
      multiplier: 1.15,
    },
    {
      id: 'Luxury Resort',
      label: 'Luxury Resort',
      baseNightLakhs: 5.5,
      stayPerGuestNightINR: 2700,
      multiplier: 1.05,
    },
    {
      id: '5-Star Hotel',
      label: '5-Star Hotel',
      baseNightLakhs: 6.0,
      stayPerGuestNightINR: 2600,
      multiplier: 1.02,
    },
    {
      id: 'Farmhouse',
      label: 'Farmhouse',
      baseNightLakhs: 4.5,
      stayPerGuestNightINR: 1700,
      multiplier: 0.9,
    },
    {
      id: 'Boutique Property',
      label: 'Boutique Property',
      baseNightLakhs: 4.0,
      stayPerGuestNightINR: 2100,
      multiplier: 0.88,
    },
  ],
  seasons: [
    {
      id: 'Oct – Dec (Peak Winter)',
      label: 'Oct – Dec (Peak Winter)',
      modifierPercent: 0,
    },
    {
      id: 'Jan – Mar (Spring Heritage)',
      label: 'Jan – Mar (Spring Heritage)',
      modifierPercent: 0,
    },
    {
      id: 'Apr – Jun (Summer Hills)',
      label: 'Apr – Jun (Summer Hills)',
      modifierPercent: 0,
    },
    {
      id: 'Jul – Sep (Monsoon Estates)',
      label: 'Jul – Sep (Monsoon Estates)',
      modifierPercent: 0,
    },
  ],
  decorTiers: [
    { id: 'Classic', label: 'Classic', multiplier: 0.62 },
    { id: 'Royal', label: 'Royal', multiplier: 1.05 },
    { id: 'Ultra-Luxury', label: 'Ultra-Luxury', multiplier: 1.85 },
  ],
  functions: [
    {
      id: 'Mehendi',
      label: 'Mehendi',
      decorLakhs: 1.8,
      cateringPerGuestINR: 950,
    },
    {
      id: 'Haldi',
      label: 'Haldi',
      decorLakhs: 1.4,
      cateringPerGuestINR: 800,
    },
    {
      id: 'Sangeet',
      label: 'Sangeet',
      decorLakhs: 3.4,
      cateringPerGuestINR: 1500,
    },
    {
      id: 'Wedding Ceremony',
      label: 'Wedding Ceremony',
      decorLakhs: 4.4,
      cateringPerGuestINR: 1650,
    },
    {
      id: 'Reception',
      label: 'Reception',
      decorLakhs: 3.6,
      cateringPerGuestINR: 1550,
    },
  ],
  vendors: {
    decorUnselectedFactor: 0.4,
    cateringUnselectedFactor: 0.55,
    cinemaBaseLakhs: 2.2,
    cinemaPerFunctionLakhs: 0.65,
    entertainmentBaseLakhs: 1.5,
    entertainmentSangeetLakhs: 2.8,
    entertainmentReceptionLakhs: 1.6,
    entertainmentPerFunctionLakhs: 0.35,
    makeupBaseLakhs: 1.6,
    hospitalityBaseLakhs: 1.2,
    hospitalityPerGuestNightINR: 320,
    hospitalityFallbackLakhs: 0.8,
  },
  categorySplitWeights: {
    venueStay: 100,
    decor: 100,
    catering: 100,
    cinema: 100,
    entertainment: 100,
    hospitality: 100,
  },
  contingencyPercent: 10,
};

function safeNum(val: unknown, fallback: number, min = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, num);
}

function safeSignedNum(val: unknown, fallback: number): number {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

export function normalizeBudgetPricingConfig(
  raw?: Partial<BudgetPricingConfig> | null
): BudgetPricingConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_BUDGET_CONFIG;
  }

  return {
    destinations:
      Array.isArray(raw.destinations) && raw.destinations.length > 0
        ? raw.destinations.map((d, idx) => ({
            id: d.id || d.label || `dest-${idx}`,
            label: d.label || d.id || `City ${idx + 1}`,
            multiplier: safeNum(d.multiplier, 1.0, 0.1),
            baseVenueOffsetLakhs: safeSignedNum(d.baseVenueOffsetLakhs, 0),
          }))
        : DEFAULT_BUDGET_CONFIG.destinations,
    venueTypes:
      Array.isArray(raw.venueTypes) && raw.venueTypes.length > 0
        ? raw.venueTypes.map((v, idx) => ({
            id: v.id || v.label || `venue-${idx}`,
            label: v.label || v.id || `Venue ${idx + 1}`,
            baseNightLakhs: safeNum(v.baseNightLakhs, 5.0, 0),
            stayPerGuestNightINR: safeNum(v.stayPerGuestNightINR, 2500, 0),
            multiplier: safeNum(v.multiplier, 1.0, 0.1),
          }))
        : DEFAULT_BUDGET_CONFIG.venueTypes,
    seasons:
      Array.isArray(raw.seasons) && raw.seasons.length > 0
        ? raw.seasons.map((s, idx) => ({
            id: s.id || s.label || `season-${idx}`,
            label: s.label || s.id || `Season ${idx + 1}`,
            modifierPercent: safeSignedNum(s.modifierPercent, 0),
          }))
        : DEFAULT_BUDGET_CONFIG.seasons,
    decorTiers:
      Array.isArray(raw.decorTiers) && raw.decorTiers.length > 0
        ? raw.decorTiers.map((t, idx) => ({
            id: t.id || t.label || `tier-${idx}`,
            label: t.label || t.id || `Tier ${idx + 1}`,
            multiplier: safeNum(t.multiplier, 1.0, 0.1),
          }))
        : DEFAULT_BUDGET_CONFIG.decorTiers,
    functions:
      Array.isArray(raw.functions) && raw.functions.length > 0
        ? raw.functions.map((f, idx) => ({
            id: f.id || f.label || `fn-${idx}`,
            label: f.label || f.id || `Function ${idx + 1}`,
            decorLakhs: safeNum(f.decorLakhs, 2.0, 0),
            cateringPerGuestINR: safeNum(f.cateringPerGuestINR, 1000, 0),
          }))
        : DEFAULT_BUDGET_CONFIG.functions,
    vendors: {
      decorUnselectedFactor: safeNum(
        raw.vendors?.decorUnselectedFactor,
        DEFAULT_BUDGET_CONFIG.vendors.decorUnselectedFactor,
        0
      ),
      cateringUnselectedFactor: safeNum(
        raw.vendors?.cateringUnselectedFactor,
        DEFAULT_BUDGET_CONFIG.vendors.cateringUnselectedFactor,
        0
      ),
      cinemaBaseLakhs: safeNum(
        raw.vendors?.cinemaBaseLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.cinemaBaseLakhs,
        0
      ),
      cinemaPerFunctionLakhs: safeNum(
        raw.vendors?.cinemaPerFunctionLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.cinemaPerFunctionLakhs,
        0
      ),
      entertainmentBaseLakhs: safeNum(
        raw.vendors?.entertainmentBaseLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.entertainmentBaseLakhs,
        0
      ),
      entertainmentSangeetLakhs: safeNum(
        raw.vendors?.entertainmentSangeetLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.entertainmentSangeetLakhs,
        0
      ),
      entertainmentReceptionLakhs: safeNum(
        raw.vendors?.entertainmentReceptionLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.entertainmentReceptionLakhs,
        0
      ),
      entertainmentPerFunctionLakhs: safeNum(
        raw.vendors?.entertainmentPerFunctionLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.entertainmentPerFunctionLakhs,
        0
      ),
      makeupBaseLakhs: safeNum(
        raw.vendors?.makeupBaseLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.makeupBaseLakhs,
        0
      ),
      hospitalityBaseLakhs: safeNum(
        raw.vendors?.hospitalityBaseLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.hospitalityBaseLakhs,
        0
      ),
      hospitalityPerGuestNightINR: safeNum(
        raw.vendors?.hospitalityPerGuestNightINR,
        DEFAULT_BUDGET_CONFIG.vendors.hospitalityPerGuestNightINR,
        0
      ),
      hospitalityFallbackLakhs: safeNum(
        raw.vendors?.hospitalityFallbackLakhs,
        DEFAULT_BUDGET_CONFIG.vendors.hospitalityFallbackLakhs,
        0
      ),
    },
    categorySplitWeights: {
      venueStay: safeNum(
        raw.categorySplitWeights?.venueStay,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.venueStay,
        0
      ),
      decor: safeNum(
        raw.categorySplitWeights?.decor,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.decor,
        0
      ),
      catering: safeNum(
        raw.categorySplitWeights?.catering,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.catering,
        0
      ),
      cinema: safeNum(
        raw.categorySplitWeights?.cinema,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.cinema,
        0
      ),
      entertainment: safeNum(
        raw.categorySplitWeights?.entertainment,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.entertainment,
        0
      ),
      hospitality: safeNum(
        raw.categorySplitWeights?.hospitality,
        DEFAULT_BUDGET_CONFIG.categorySplitWeights.hospitality,
        0
      ),
    },
    contingencyPercent: safeNum(
      raw.contingencyPercent,
      DEFAULT_BUDGET_CONFIG.contingencyPercent,
      0
    ),
  };
}

export interface BudgetEstimateInput {
  destination: string;
  venueTypeId: string;
  decorTierId: string;
  seasonId: string;
  nights: number;
  guestCount: number;
  selectedFunctions: string[];
  vendorsNeeded: string[];
}

export interface BudgetBreakdownCategory {
  label: string;
  amountLakhs: number;
  sharePercent: number;
}

export interface BudgetEstimateResult {
  categories: BudgetBreakdownCategory[];
  subtotalLakhs: number;
  contingencyPercent: number;
  contingencyLakhs: number;
  contingencySharePercent: number;
  totalLakhs: number;
  seasonModifierPercent: number;
  locationMultiplier: number;
}

export function formatBudgetLakhsOrCrores(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${cr.toFixed(cr % 1 === 0 ? 1 : 2)} Cr`;
  }
  return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
}

export function computeBudgetEstimate(
  configInput: BudgetPricingConfig,
  input: BudgetEstimateInput
): BudgetEstimateResult {
  const config = normalizeBudgetPricingConfig(configInput);

  const activeDest =
    config.destinations.find(
      (d) =>
        d.id === input.destination ||
        d.label.toLowerCase() === input.destination.toLowerCase()
    ) || null;
  const locMult = activeDest
    ? activeDest.multiplier
    : getDefaultLocationMultiplier(input.destination);
  const venueOffsetLakhs = activeDest?.baseVenueOffsetLakhs || 0;

  const activeVenueType =
    config.venueTypes.find((v) => v.id === input.venueTypeId) ??
    config.venueTypes[0];

  const activeDecorTier =
    config.decorTiers.find((d) => d.id === input.decorTierId) ??
    config.decorTiers[1] ??
    config.decorTiers[0];

  const activeSeason =
    config.seasons.find(
      (s) => s.id === input.seasonId || s.label === input.seasonId
    ) ?? config.seasons[0];
  const seasonModifierPercent = activeSeason?.modifierPercent || 0;
  const seasonMult = Math.max(0.5, 1 + seasonModifierPercent / 100);

  const activeConfigs = config.functions.filter((fn) =>
    input.selectedFunctions.includes(fn.id)
  );
  const selectedFnCount = Math.max(1, activeConfigs.length);

  const combinedMult = locMult * activeVenueType.multiplier;
  const guestScale = Math.max(0.7, Math.min(1.7, 0.72 + input.guestCount / 1000));
  const tierExperienceScale = 0.58 + activeDecorTier.multiplier * 0.44;
  const w = config.categorySplitWeights;
  const v = config.vendors;

  // 1. Venue & Stay
  const venueStayLakhs = Math.max(
    0,
    ((input.nights * activeVenueType.baseNightLakhs +
      venueOffsetLakhs +
      (input.guestCount * input.nights * activeVenueType.stayPerGuestNightINR) /
        100000) *
      locMult *
      tierExperienceScale *
      seasonMult *
      (w.venueStay / 100))
  );

  // 2. Floral & Mandap Decor
  const hasDecor = input.vendorsNeeded.includes('Decor');
  const decorLakhs =
    (hasDecor ? 1 : v.decorUnselectedFactor) *
    activeConfigs.reduce((sum, fn) => sum + fn.decorLakhs, 0) *
    activeDecorTier.multiplier *
    locMult *
    guestScale *
    seasonMult *
    (w.decor / 100);

  // 3. Culinary & Bar
  const hasCatering = input.vendorsNeeded.includes('Catering & Bar');
  const cateringLakhs =
    (hasCatering ? 1 : v.cateringUnselectedFactor) *
    (activeConfigs.reduce(
      (sum, fn) => sum + fn.cateringPerGuestINR * input.guestCount,
      0
    ) /
      100000) *
    combinedMult *
    (0.55 + activeDecorTier.multiplier * 0.45) *
    seasonMult *
    (w.catering / 100);

  // 4. Cinema & Photography
  const cinemaLakhs = input.vendorsNeeded.includes('Photography & Cinema')
    ? (v.cinemaBaseLakhs + selectedFnCount * v.cinemaPerFunctionLakhs) *
      locMult *
      tierExperienceScale *
      seasonMult *
      (w.cinema / 100)
    : 0;

  // 5. Entertainment & Artists
  const hasSangeet = input.selectedFunctions.includes('Sangeet');
  const hasReception = input.selectedFunctions.includes('Reception');
  const entertainmentLakhs = input.vendorsNeeded.includes('Entertainment & DJ')
    ? (v.entertainmentBaseLakhs +
        (hasSangeet ? v.entertainmentSangeetLakhs : 0) +
        (hasReception ? v.entertainmentReceptionLakhs : 0) +
        selectedFnCount * v.entertainmentPerFunctionLakhs) *
      locMult *
      (0.52 + activeDecorTier.multiplier * 0.48) *
      seasonMult *
      (w.entertainment / 100)
    : 0;

  // 6. Hospitality, Styling & Logistics
  const hasMakeup = input.vendorsNeeded.includes('Makeup & Styling');
  const hasHospitality = input.vendorsNeeded.includes('Guest Hospitality');
  const hospitalityLakhs =
    ((hasMakeup ? v.makeupBaseLakhs : 0) +
      (hasHospitality
        ? v.hospitalityBaseLakhs +
          (input.guestCount * v.hospitalityPerGuestNightINR * input.nights) /
            100000
        : v.hospitalityFallbackLakhs)) *
    locMult *
    tierExperienceScale *
    seasonMult *
    (w.hospitality / 100);

  const rawCategories = [
    { label: 'Venue & Stay', amountLakhs: venueStayLakhs },
    { label: 'Floral & Mandap Decor', amountLakhs: decorLakhs },
    { label: 'Culinary & Bar', amountLakhs: cateringLakhs },
    { label: 'Cinema & Photography', amountLakhs: cinemaLakhs },
    { label: 'Entertainment & Artists', amountLakhs: entertainmentLakhs },
    {
      label: 'Hospitality, Styling & Logistics',
      amountLakhs: hospitalityLakhs,
    },
  ].filter((c) => c.amountLakhs > 0);

  const subtotalLakhs = rawCategories.reduce(
    (sum, c) => sum + c.amountLakhs,
    0
  );
  const contingencyPercent = config.contingencyPercent;
  const contingencyLakhs = subtotalLakhs * (contingencyPercent / 100);
  const totalLakhs = Math.max(0.01, subtotalLakhs + contingencyLakhs);

  const categories: BudgetBreakdownCategory[] = rawCategories.map((c) => ({
    label: c.label,
    amountLakhs: Number(c.amountLakhs.toFixed(2)),
    sharePercent: Math.round((c.amountLakhs / totalLakhs) * 100),
  }));

  const contingencySharePercent = Math.round(
    (contingencyLakhs / totalLakhs) * 100
  );

  return {
    categories,
    subtotalLakhs: Number(subtotalLakhs.toFixed(2)),
    contingencyPercent,
    contingencyLakhs: Number(contingencyLakhs.toFixed(2)),
    contingencySharePercent,
    totalLakhs: Number(totalLakhs.toFixed(2)),
    seasonModifierPercent,
    locationMultiplier: locMult,
  };
}
