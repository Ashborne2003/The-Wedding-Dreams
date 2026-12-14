import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { verifyTurnstileToken } from '@/lib/turnstile';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      bucket?: string;
      turnstileToken?: string;
    };

    const bucket = body.bucket?.trim() || 'submissions';
    const rate = checkRateLimit(req, bucket);

    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: rate.message },
        {
          status: 429,
          headers: {
            'Retry-After': String(rate.retryAfterSec ?? 60),
          },
        }
      );
    }

    const turnstile = await verifyTurnstileToken(
      body.turnstileToken,
      getClientIp(req)
    );
    if (!turnstile.ok) {
      return NextResponse.json(
        { ok: false, error: turnstile.error },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
