import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await context.params;
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveAdminCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }
    if (!canManageClientsPortal(resolved.profile)) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions.' },
        { status: 403 }
      );
    }
    if (!resolved.serviceClient) {
      return NextResponse.json({ ok: true, messages: [] });
    }

    const { data, error } = await resolved.serviceClient
      .from('client_messages')
      .select('*')
      .eq('client_user_id', userId)
      .order('created_at', { ascending: true });

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json({ ok: true, messages: [], tableMissing: true });
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, messages: data ?? [] });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch client messages.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      sender_name?: string;
      message_text?: string;
      media_url?: string;
      media_type?: 'image' | 'video' | null;
    };

    const resolved = await resolveAdminCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }
    if (!canManageClientsPortal(resolved.profile) || !resolved.serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions.' },
        { status: 403 }
      );
    }

    const messageText = (body.message_text ?? '').trim();
    const mediaUrl = (body.media_url ?? '').trim() || null;
    const mediaType =
      body.media_type === 'image' || body.media_type === 'video'
        ? body.media_type
        : null;

    if (!messageText && !mediaUrl) {
      return NextResponse.json(
        { ok: false, error: 'Message text or media attachment is required.' },
        { status: 400 }
      );
    }

    const { data: inserted, error } = await resolved.serviceClient
      .from('client_messages')
      .insert({
        client_user_id: userId,
        sender_role: 'admin',
        sender_name:
          (body.sender_name ?? '').trim() ||
          resolved.profile.full_name ||
          'Atelier Concierge',
        message_text: messageText || null,
        media_url: mediaUrl,
        media_type: mediaUrl ? mediaType : null,
      })
      .select('*')
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to send message.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, message: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error sending message.' },
      { status: 500 }
    );
  }
}
