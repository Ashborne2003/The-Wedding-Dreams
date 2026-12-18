import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';

export async function GET(request: NextRequest) {
  try {
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveAdminCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    return NextResponse.json({
      ok: true,
      profile: resolved.profile,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to verify admin profile.' },
      { status: 500 }
    );
  }
}
