import { NextRequest, NextResponse } from 'next/server';
import {
  createServiceSupabaseClient,
  resolveAdminCaller,
} from '@/lib/adminRbac';
import { isMissingRelationError } from '@/lib/clientPortalServer';

const ALLOWED_TYPES = [
  'blackout',
  'booked_wedding',
  'room_block',
  'consultation_slot',
] as const;

type AvailabilityEntryType = (typeof ALLOWED_TYPES)[number];

function normalizeType(raw: unknown): AvailabilityEntryType {
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toLowerCase();
    if ((ALLOWED_TYPES as readonly string[]).includes(trimmed)) {
      return trimmed as AvailabilityEntryType;
    }
  }
  return 'blackout';
}

function isValidIsoDate(raw: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(raw);
}

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope');

    // Public date-picker check: strictly returns date ranges & type only (ZERO private notes/titles)
    if (scope === 'public') {
      const serviceClient = createServiceSupabaseClient();
      if (!serviceClient) {
        return NextResponse.json({
          ok: true,
          blockedRanges: [],
          tableMissing: false,
        });
      }

      const { data, error } = await serviceClient
        .from('atelier_availability_entries')
        .select('entry_date, end_date, entry_type')
        .eq('is_public_blocked', true)
        .in('entry_type', ['blackout', 'booked_wedding', 'room_block'])
        .order('entry_date', { ascending: true });

      if (error) {
        if (isMissingRelationError(error)) {
          return NextResponse.json({
            ok: true,
            blockedRanges: [],
            tableMissing: true,
          });
        }
        return NextResponse.json({
          ok: true,
          blockedRanges: [],
          tableMissing: false,
        });
      }

      return NextResponse.json({
        ok: true,
        blockedRanges: data ?? [],
        tableMissing: false,
      });
    }

    // Full Admin read
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveAdminCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!resolved.serviceClient) {
      return NextResponse.json({
        ok: true,
        entries: [],
        tableMissing: false,
        missingServiceKey: true,
      });
    }

    const { data, error } = await resolved.serviceClient
      .from('atelier_availability_entries')
      .select('*')
      .order('entry_date', { ascending: true });

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json({
          ok: true,
          entries: [],
          tableMissing: true,
        });
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      entries: data ?? [],
      tableMissing: false,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to load availability calendar.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      entry_date?: string;
      end_date?: string | null;
      entry_type?: string;
      title?: string;
      venue_name?: string | null;
      slot_time?: string | null;
      notes?: string | null;
      is_public_blocked?: boolean;
    };

    const resolved = await resolveAdminCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!resolved.serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Missing Supabase service key.' },
        { status: 500 }
      );
    }

    const entryDate = (body.entry_date ?? '').trim();
    const endDate = (body.end_date ?? '').trim() || null;
    const entryType = normalizeType(body.entry_type);
    const title = (body.title ?? '').trim();

    if (!entryDate || !isValidIsoDate(entryDate)) {
      return NextResponse.json(
        { ok: false, error: 'A valid start date (YYYY-MM-DD) is required.' },
        { status: 400 }
      );
    }
    if (endDate && !isValidIsoDate(endDate)) {
      return NextResponse.json(
        { ok: false, error: 'End date must be in YYYY-MM-DD format.' },
        { status: 400 }
      );
    }
    if (endDate && endDate < entryDate) {
      return NextResponse.json(
        { ok: false, error: 'End date cannot be earlier than start date.' },
        { status: 400 }
      );
    }
    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Entry title is required.' },
        { status: 400 }
      );
    }

    const isPublicBlocked =
      entryType === 'consultation_slot'
        ? false
        : body.is_public_blocked !== false;

    const { data: inserted, error } = await resolved.serviceClient
      .from('atelier_availability_entries')
      .insert({
        entry_date: entryDate,
        end_date: endDate,
        entry_type: entryType,
        title,
        venue_name: (body.venue_name ?? '').trim() || null,
        slot_time: (body.slot_time ?? '').trim() || null,
        notes: (body.notes ?? '').trim() || null,
        is_public_blocked: isPublicBlocked,
      })
      .select('*')
      .single();

    if (error || !inserted) {
      if (isMissingRelationError(error)) {
        return NextResponse.json(
          {
            ok: false,
            tableMissing: true,
            error:
              'Run supabase/sprint2_availability.sql in Supabase SQL Editor first.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to save entry.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, entry: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error saving availability entry.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
    };
    const id = (body.id ?? request.nextUrl.searchParams.get('id') ?? '').trim();

    const resolved = await resolveAdminCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!resolved.serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Missing Supabase service key.' },
        { status: 500 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { ok: false, error: 'Entry ID is required.' },
        { status: 400 }
      );
    }

    const { error } = await resolved.serviceClient
      .from('atelier_availability_entries')
      .delete()
      .eq('id', id);

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json(
          {
            ok: false,
            tableMissing: true,
            error:
              'Run supabase/sprint2_availability.sql in Supabase SQL Editor first.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error deleting entry.' },
      { status: 500 }
    );
  }
}
