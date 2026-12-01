import { DirectorySortOption, Vendor } from '@/lib/twd-types';

export interface SelectOptionItem {
  value: string;
  label: string;
}

export const DIRECTORY_SORT_OPTIONS: readonly {
  value: DirectorySortOption;
  label: string;
}[] = [
  { value: 'relevance', label: 'Sort: Relevance' },
  { value: 'popular', label: 'Sort: Popular' },
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'price-asc', label: 'Price: Low to High' },
];

export const VENUE_BUDGET_OPTIONS: readonly SelectOptionItem[] = [
  { value: '', label: 'All Budgets (₹ Lakhs)' },
  { value: 'under-15', label: 'Under ₹15 Lakhs' },
  { value: '15-30', label: '₹15 – ₹30 Lakhs' },
  { value: '30-50', label: '₹30 – ₹50 Lakhs' },
  { value: '50-plus', label: '₹50+ Lakhs' },
];

export const VENDOR_BUDGET_OPTIONS: readonly SelectOptionItem[] = [
  { value: '', label: 'All Budgets (₹ Lakhs)' },
  { value: 'under-1', label: 'Under ₹1 Lakh' },
  { value: '1-3', label: '₹1 – ₹3 Lakhs' },
  { value: '3-8', label: '₹3 – ₹8 Lakhs' },
  { value: '8-plus', label: '₹8+ Lakhs' },
];

export function matchesBudgetRange(
  priceInLakhs: number,
  budgetRange: string
): boolean {
  if (!budgetRange) return true;
  switch (budgetRange) {
    case 'under-15':
      return priceInLakhs < 15;
    case '15-30':
      return priceInLakhs >= 15 && priceInLakhs <= 30;
    case '30-50':
      return priceInLakhs > 30 && priceInLakhs <= 50;
    case '50-plus':
      return priceInLakhs > 50;
    case 'under-1':
      return priceInLakhs < 1;
    case '1-3':
      return priceInLakhs >= 1 && priceInLakhs <= 3;
    case '3-8':
      return priceInLakhs > 3 && priceInLakhs <= 8;
    case '8-plus':
      return priceInLakhs > 8;
    default:
      return true;
  }
}

const VENDOR_THEME_KEYWORDS: Record<string, readonly string[]> = {
  'Royal Heritage': [
    'royal',
    'heritage',
    'palace',
    'rajputana',
    'jaipur',
    'udaipur',
    'jodhpur',
    'neemrana',
    'pichwai',
    'brass',
    'vintage',
    'palki',
    'doli',
    'pandit',
    'safa',
    'mandap',
    'traditional',
    'folk',
  ],
  'Pastel Floral': [
    'pastel',
    'floral',
    'flower',
    'blush',
    'rose',
    'jasmine',
    'orchid',
    'botanical',
    'mehendi',
    'haldi',
    'courtyard',
    'garland',
    'daylight',
  ],
  'Modern Minimal': [
    'modern',
    'minimal',
    'contemporary',
    'architectural',
    'glass',
    'candle',
    'crystal',
    'editorial',
    'candid',
    'drone',
    '360',
    'molecular',
    'mixologist',
    'stylist',
    'streaming',
  ],
  'Sufi Night': [
    'sufi',
    'cocktail',
    'sangeet',
    'night',
    'dj',
    'live band',
    'singer',
    'dhol',
    'candlelight',
    'bar',
    'flair',
    'fire',
    'led',
    'acoustic',
    'chandelier',
    'velvet',
  ],
  'Destination Beach/Hills': [
    'destination',
    'hills',
    'mussoorie',
    'rishikesh',
    'corbett',
    'tehri',
    'naukuchiatal',
    'mukteshwar',
    'udaipur',
    'jodhpur',
    'jaipur',
    'helicopter',
    'airport',
    'hotel',
    'logistics',
    'rsvp',
  ],
};

/**
 * Matches a vendor against a celebration theme using their specialties,
 * subcategories, portfolio highlights, location, and description.
 */
export function matchesVendorTheme(vendor: Vendor, theme: string): boolean {
  if (!theme) return true;
  const keywords = VENDOR_THEME_KEYWORDS[theme];
  if (!keywords) return true;

  const haystack = [
    vendor.name,
    vendor.category,
    vendor.location,
    vendor.description,
    ...vendor.subCategories,
    ...vendor.specialties,
    ...vendor.portfolioHighlights,
  ]
    .join(' ')
    .toLowerCase();

  return keywords.some((kw) => haystack.includes(kw));
}

export function sortDirectoryItems<
  T extends { featured: boolean; rating: number; startingPrice: number },
>(items: T[], sortBy: DirectorySortOption): T[] {
  if (sortBy === 'relevance') {
    return items;
  }

  const copy = [...items];
  switch (sortBy) {
    case 'popular':
      return copy.sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return 0;
      });
    case 'newest':
      return copy.reverse();
    case 'price-desc':
      return copy.sort((a, b) => b.startingPrice - a.startingPrice);
    case 'price-asc':
      return copy.sort((a, b) => a.startingPrice - b.startingPrice);
    default:
      return copy;
  }
}

export function getBudgetLabel(
  options: readonly SelectOptionItem[],
  value: string
): string {
  return options.find((opt) => opt.value === value)?.label ?? value;
}

export function getSortLabel(value: DirectorySortOption): string {
  return (
    DIRECTORY_SORT_OPTIONS.find((opt) => opt.value === value)?.label ??
    'Sort: Relevance'
  );
}

