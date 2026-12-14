import { NextRequest } from 'next/server';

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 3;

export const RATE_LIMIT_MESSAGE =
  'Too many requests. Please wait a few minutes before submitting again, or reach us directly at +91 98712 11995.';

const ipHits = new Map<string, number[]>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local-unknown';
}

export function checkRateLimit(
  req: NextRequest,
  bucket = 'default'
): { allowed: boolean; retryAfterSec?: number; message?: string } {
  const ip = `${bucket}:${getClientIp(req)}`;
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const existing = (ipHits.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (existing.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
    );
    ipHits.set(ip, existing);
    return {
      allowed: false,
      retryAfterSec,
      message: RATE_LIMIT_MESSAGE,
    };
  }

  existing.push(now);
  ipHits.set(ip, existing);
  return { allowed: true };
}
