import crypto from 'node:crypto';
import type {
  DietaryPreference,
  EventGuestRecord,
  GuestSummaryStats,
  WeddingFunctionItem,
} from '@/lib/clientPortalTypes';

export function generateInviteToken(): string {
  return crypto.randomBytes(8).toString('base64url');
}

export function buildInviteSlugBase(
  coupleName: string,
  weddingDate?: string | null
): string {
  const cleaned = coupleName
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/\b(weds|and)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const yearMatch = (weddingDate ?? '').match(/\b(20\d{2})\b/);
  const yearSuffix = yearMatch ? `-${yearMatch[1]}` : '';
  return `${cleaned || 'wedding'}${yearSuffix}`;
}

export function sanitizeWeddingFunctions(
  raw: unknown
): WeddingFunctionItem[] {
  if (!Array.isArray(raw)) return [];
  const items: WeddingFunctionItem[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const row = raw[i];
    if (!row || typeof row !== 'object') continue;
    const obj = row as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name) continue;
    items.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `fn-${i + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name,
      date: typeof obj.date === 'string' ? obj.date.trim() : '',
      time: typeof obj.time === 'string' ? obj.time.trim() : '',
      venue_name:
        typeof obj.venue_name === 'string' ? obj.venue_name.trim() : '',
      maps_url: typeof obj.maps_url === 'string' ? obj.maps_url.trim() : '',
      dress_code:
        typeof obj.dress_code === 'string' ? obj.dress_code.trim() : '',
    });
  }
  return items;
}

export function computeGuestStats(
  guests: EventGuestRecord[],
  weddingFunctions: WeddingFunctionItem[] = []
): GuestSummaryStats {
  const dietaryCounts: Record<DietaryPreference, number> = {
    Veg: 0,
    'Non-Veg': 0,
    Jain: 0,
    Mixed: 0,
  };

  const functionCounts: Record<string, number> = {};
  for (const fn of weddingFunctions) {
    if (fn.name) functionCounts[fn.name] = 0;
  }

  let totalExpectedHeadcount = 0;
  let confirmedAdults = 0;
  let confirmedKids = 0;
  let confirmedFamilies = 0;
  let maybeFamilies = 0;
  let declinedFamilies = 0;
  let pendingFamilies = 0;
  let outstationPickupsNeeded = 0;

  for (const g of guests) {
    totalExpectedHeadcount += Number(g.expected_headcount || 0);
    const rsvp = g.rsvp;
    if (!rsvp) {
      pendingFamilies += 1;
      continue;
    }

    if (rsvp.attending_status === 'Yes') {
      confirmedFamilies += 1;
      const adults = Math.max(0, Number(rsvp.confirmed_adults || 0));
      const kids = Math.max(0, Number(rsvp.confirmed_kids || 0));
      const partyHeadcount = adults + kids;
      confirmedAdults += adults;
      confirmedKids += kids;

      const diet = rsvp.dietary_preference || 'Veg';
      if (diet in dietaryCounts) {
        dietaryCounts[diet] += partyHeadcount > 0 ? partyHeadcount : 1;
      }

      if (rsvp.pickup_needed) {
        outstationPickupsNeeded += 1;
      }

      const invited = Array.isArray(g.invited_functions)
        ? g.invited_functions
        : [];
      for (const fnName of invited) {
        functionCounts[fnName] =
          (functionCounts[fnName] ?? 0) +
          (partyHeadcount > 0 ? partyHeadcount : g.expected_headcount || 1);
      }
    } else if (rsvp.attending_status === 'Maybe') {
      maybeFamilies += 1;
      if (rsvp.pickup_needed) {
        outstationPickupsNeeded += 1;
      }
    } else if (rsvp.attending_status === 'No') {
      declinedFamilies += 1;
    }
  }

  return {
    totalGuests: guests.length,
    totalExpectedHeadcount,
    confirmedHeadcount: confirmedAdults + confirmedKids,
    confirmedAdults,
    confirmedKids,
    confirmedFamilies,
    maybeFamilies,
    declinedFamilies,
    pendingFamilies,
    outstationPickupsNeeded,
    dietaryCounts,
    functionCounts,
  };
}
