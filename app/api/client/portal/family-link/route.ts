import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';

function generateFamilyToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      family_share_enabled?: boolean;
      regenerate?: boolean;
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;

    const { data: eventRow, error: eventErr } = await dbClient
      .from('client_events')
      .select('id, family_share_token, family_share_enabled')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr) {
      if (isMissingRelationError(eventErr)) {
        return NextResponse.json(
          {
            ok: false,
            tableMissing: true,
            error: 'Client events table is not initialized.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: eventErr.message },
        { status: 500 }
      );
    }

    if (!eventRow) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'No confirmed wedding booking found for your account yet.',
        },
        { status: 404 }
      );
    }

    const nextEnabled =
      typeof body.family_share_enabled === 'boolean'
        ? body.family_share_enabled
        : Boolean(eventRow.family_share_enabled);

    const existingToken =
      typeof eventRow.family_share_token === 'string' &&
      eventRow.family_share_token.trim()
        ? eventRow.family_share_token.trim()
        : null;

    const shouldGenerate =
      Boolean(body.regenerate) || (nextEnabled && !existingToken);

    const nextToken = shouldGenerate ? generateFamilyToken() : existingToken;

    const { data: updated, error: updateErr } = await dbClient
      .from('client_events')
      .update({
        family_share_enabled: nextEnabled,
        family_share_token: nextToken,
      })
      .eq('id', eventRow.id)
      .eq('client_user_id', user.id)
      .select('id, family_share_enabled, family_share_token')
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        {
          ok: false,
          error: updateErr?.message || 'Unable to update family share link.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      family_share_enabled: Boolean(updated.family_share_enabled),
      family_share_token: updated.family_share_token ?? null,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating family share settings.' },
      { status: 500 }
    );
  }
}
