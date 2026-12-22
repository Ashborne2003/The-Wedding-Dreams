import { NextRequest, NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/adminRbac';
import { isMissingRelationError } from '@/lib/clientPortalServer';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = (token ?? '').trim();

    if (!cleanToken || cleanToken.length < 12) {
      return NextResponse.json(
        { ok: false, error: 'Family share link is invalid or disabled.' },
        { status: 404 }
      );
    }

    const serviceClient = createServiceSupabaseClient();
    if (!serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Service configuration unavailable.' },
        { status: 500 }
      );
    }

    // Strictly select ONLY public-safe event overview columns
    const { data: eventRow, error: eventErr } = await serviceClient
      .from('client_events')
      .select(
        'id, couple_name, wedding_date, wedding_city, status, family_share_enabled'
      )
      .eq('family_share_token', cleanToken)
      .eq('family_share_enabled', true)
      .maybeSingle();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        { ok: false, error: 'Family share link is invalid or disabled.' },
        { status: 404 }
      );
    }

    const [checklistRes, proposalsRes, decorRes] = await Promise.all([
      serviceClient
        .from('event_checklist_items')
        .select(
          'id, event_id, function_name, title, description, due_date, owner_side, status, created_at'
        )
        .eq('event_id', eventRow.id)
        .order('created_at', { ascending: true }),
      serviceClient
        .from('event_proposals')
        .select(
          'id, event_id, category, title, subtitle, price_estimate, image_url, planner_notes, client_status, updated_at'
        )
        .eq('event_id', eventRow.id)
        .order('updated_at', { ascending: false }),
      serviceClient
        .from('event_decor_updates')
        .select(
          'id, event_id, function_name, title, caption, media_url, media_type, uploaded_by_name, client_reaction, client_comment, created_at'
        )
        .eq('event_id', eventRow.id)
        .order('created_at', { ascending: false }),
    ]);

    const decorUpdates =
      decorRes.error && isMissingRelationError(decorRes.error)
        ? []
        : decorRes.data ?? [];

    return NextResponse.json(
      {
        ok: true,
        readOnly: true,
        event: {
          id: eventRow.id,
          couple_name: eventRow.couple_name,
          wedding_date: eventRow.wedding_date,
          wedding_city: eventRow.wedding_city,
          status: eventRow.status,
        },
        checklist: checklistRes.data ?? [],
        proposals: proposalsRes.data ?? [],
        decorUpdates,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to load family wedding view.' },
      { status: 500 }
    );
  }
}
