import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';

export async function GET(request: NextRequest) {
  try {
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveClientCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;
    const { data, error } = await dbClient
      .from('client_messages')
      .select('*')
      .eq('client_user_id', user.id)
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

    return NextResponse.json({
      ok: true,
      messages: Array.isArray(data) ? data : [],
      tableMissing: false,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch messages.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      sender_name?: string;
      message_text?: string;
      media_url?: string;
      media_type?: 'image' | 'video' | null;
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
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

    const { user, dbClient } = resolved;
    const fallbackName =
      (typeof user.user_metadata?.full_name === 'string' &&
        user.user_metadata.full_name.trim()) ||
      user.email ||
      'Client';

    const { data: inserted, error } = await dbClient
      .from('client_messages')
      .insert({
        client_user_id: user.id,
        sender_role: 'client',
        sender_name: (body.sender_name ?? '').trim() || fallbackName,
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
      { ok: false, error: 'Unable to send message.' },
      { status: 500 }
    );
  }
}
