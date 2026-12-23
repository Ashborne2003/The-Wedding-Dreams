export const DUPLICATE_PARTNER_ERROR =
  'This business/venue is already registered or currently under review on The Wedding Dreams®. To update an existing listing, please contact us at +91 98712 11995.';

export function normalizePhone10(raw?: string | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function normalizeEmail(raw?: string | null): string {
  return (raw ?? '').trim().toLowerCase();
}

export function normalizeBusinessName(raw?: string | null): string {
  return (raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^the\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCity(raw?: string | null): string {
  return (raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeMapsUrl(raw?: string | null): string {
  return (raw ?? '').trim().toLowerCase().replace(/\/+$/, '');
}

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'rediffmail.com',
  'icloud.com',
]);

export function isPersonalEmailDomain(email?: string | null): boolean {
  const clean = normalizeEmail(email);
  const atIdx = clean.lastIndexOf('@');
  if (atIdx < 0) return false;
  const domain = clean.slice(atIdx + 1);
  return PERSONAL_EMAIL_DOMAINS.has(domain);
}

function tokenizeBusinessName(raw?: string | null): string[] {
  return normalizeBusinessName(raw)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function isSimilarBusinessName(aRaw: string, bRaw: string): boolean {
  const a = normalizeBusinessName(aRaw).replace(/[^a-z0-9\s]/g, ' ').trim();
  const b = normalizeBusinessName(bRaw).replace(/[^a-z0-9\s]/g, ' ').trim();
  if (!a || !b) return false;
  if (a === b) return true;

  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  if (shorter.length >= 5 && longer.includes(shorter)) {
    return true;
  }

  const tokensA = tokenizeBusinessName(aRaw);
  const tokensB = new Set(tokenizeBusinessName(bRaw));
  if (tokensA.length === 0 || tokensB.size === 0) return false;

  const shared = tokensA.filter((t) => tokensB.has(t)).length;
  const minLen = Math.min(tokensA.length, tokensB.size);
  if (minLen >= 2 && shared / minLen >= 0.65) {
    return true;
  }
  return false;
}

export interface FuzzyDuplicateMatch {
  matchedName: string;
  matchedId: string;
  matchedPhone: string;
  source: 'Live Venue' | 'Live Vendor' | 'Partner Application';
}

export function findFuzzyDuplicateMatch(
  target: {
    id: string;
    businessName: string;
    phone: string;
    email: string;
  },
  venues: readonly { id: string; name: string }[],
  vendors: readonly { id: string; name: string }[],
  partnerApps: readonly {
    id: string;
    businessName: string;
    phone: string;
    email: string;
    status: string;
  }[]
): FuzzyDuplicateMatch | null {
  const tPhone = normalizePhone10(target.phone);
  const tEmail = normalizeEmail(target.email);

  for (const v of venues) {
    if (isSimilarBusinessName(target.businessName, v.name)) {
      return {
        matchedName: v.name,
        matchedId: v.id,
        matchedPhone: 'N/A (Live Venue)',
        source: 'Live Venue',
      };
    }
  }

  for (const v of vendors) {
    if (isSimilarBusinessName(target.businessName, v.name)) {
      return {
        matchedName: v.name,
        matchedId: v.id,
        matchedPhone: 'N/A (Live Vendor)',
        source: 'Live Vendor',
      };
    }
  }

  for (const app of partnerApps) {
    if (app.id === target.id || app.status === 'Rejected') continue;
    const samePhone = Boolean(tPhone && normalizePhone10(app.phone) === tPhone);
    const sameEmail = Boolean(tEmail && normalizeEmail(app.email) === tEmail);
    const similarName = isSimilarBusinessName(
      target.businessName,
      app.businessName
    );
    if (samePhone || sameEmail || similarName) {
      return {
        matchedName: app.businessName,
        matchedId: app.id,
        matchedPhone: app.phone || 'Not provided',
        source: 'Partner Application',
      };
    }
  }

  return null;
}
