import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';
import { SUPABASE_STORAGE_BUCKET } from '@/lib/supabaseClient';

const ALLOWED_FUNCTIONS = [
  'General',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
] as const;

function normalizeFunctionName(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return 'General';
  const match = ALLOWED_FUNCTIONS.find(
    (f) => f.toLowerCase() === trimmed.toLowerCase()
  );
  return match ?? trimmed;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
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
      return NextResponse.json({ ok: true, updates: [] });
    }

    const { data, error } = await resolved.serviceClient
      .from('event_decor_updates')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json({ ok: true, updates: [], tableMissing: true });
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, updates: data ?? [] });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch decor updates.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    const contentType = request.headers.get('content-type') || '';

    let accessToken: string | undefined;
    let functionName = 'General';
    let title = '';
    let caption = '';
    let mediaUrl = '';
    let mediaType: 'image' | 'video' = 'image';
    let uploadedByName = '';
    let formFile: File | null = null;
    let base64ImageDataUrl = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawToken = formData.get('accessToken');
      if (typeof rawToken === 'string' && rawToken.trim()) {
        accessToken = rawToken.trim();
      }
      functionName = normalizeFunctionName(
        String(formData.get('function_name') ?? '')
      );
      title = String(formData.get('title') ?? '').trim();
      caption = String(formData.get('caption') ?? '').trim();
      uploadedByName = String(formData.get('uploaded_by_name') ?? '').trim();
      const maybeUrl = String(formData.get('media_url') ?? '').trim();
      if (maybeUrl) mediaUrl = maybeUrl;
      const maybeType = String(formData.get('media_type') ?? '').trim();
      if (maybeType === 'video' || maybeType === 'image') {
        mediaType = maybeType;
      }
      const fileEntry = formData.get('file');
      if (fileEntry instanceof File && fileEntry.size > 0) {
        formFile = fileEntry;
      }
    } else {
      const body = (await request.json().catch(() => ({}))) as {
        accessToken?: string;
        function_name?: string;
        title?: string;
        caption?: string;
        media_url?: string;
        media_data_url?: string;
        image_base64?: string;
        media_type?: 'image' | 'video';
        uploaded_by_name?: string;
      };
      accessToken = body.accessToken;
      functionName = normalizeFunctionName(body.function_name);
      title = (body.title ?? '').trim();
      caption = (body.caption ?? '').trim();
      mediaUrl = (body.media_url ?? '').trim();
      base64ImageDataUrl = (
        body.media_data_url ??
        body.image_base64 ??
        ''
      ).trim();
      mediaType = body.media_type === 'video' ? 'video' : 'image';
      uploadedByName = (body.uploaded_by_name ?? '').trim();
    }

    const resolved = await resolveAdminCaller(request, accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }
    if (!canManageClientsPortal(resolved.profile) || !resolved.serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions or missing service key.' },
        { status: 403 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Update title is required.' },
        { status: 400 }
      );
    }

    if (formFile) {
      const isVideo = formFile.type.startsWith('video/');
      const isImage = formFile.type.startsWith('image/');
      if (!isVideo && !isImage) {
        return NextResponse.json(
          { ok: false, error: 'File must be an image or video.' },
          { status: 400 }
        );
      }
      mediaType = isVideo ? 'video' : 'image';
      const safeName = formFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `event-decor/${eventId}/${Date.now()}-${safeName}`;
      const buffer = Buffer.from(await formFile.arrayBuffer());
      const { error: uploadErr } = await resolved.serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(path, buffer, {
          contentType: formFile.type || undefined,
          upsert: false,
        });
      if (uploadErr) {
        return NextResponse.json(
          { ok: false, error: uploadErr.message || 'Storage upload failed.' },
          { status: 500 }
        );
      }
      const { data: pubData } = resolved.serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(path);
      mediaUrl = pubData?.publicUrl || '';
    } else if (base64ImageDataUrl) {
      const match = base64ImageDataUrl.match(
        /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i
      );
      if (!match) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Invalid base64 image format. Expected PNG, JPEG, or WebP.',
          },
          { status: 400 }
        );
      }
      const mimeType = match[1].toLowerCase();
      const ext = mimeType.includes('png')
        ? 'png'
        : mimeType.includes('webp')
          ? 'webp'
          : 'jpg';
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'Image payload is empty.' },
          { status: 400 }
        );
      }
      mediaType = 'image';
      const path = `event-decor/${eventId}/${Date.now()}-3d-concept.${ext}`;
      const { error: uploadErr } = await resolved.serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(path, buffer, {
          contentType: mimeType,
          upsert: false,
        });
      if (uploadErr) {
        return NextResponse.json(
          { ok: false, error: uploadErr.message || 'Storage upload failed.' },
          { status: 500 }
        );
      }
      const { data: pubData } = resolved.serviceClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(path);
      mediaUrl = pubData?.publicUrl || '';
    }

    if (!mediaUrl) {
      return NextResponse.json(
        { ok: false, error: 'Photo or video upload is required.' },
        { status: 400 }
      );
    }

    const { data: inserted, error } = await resolved.serviceClient
      .from('event_decor_updates')
      .insert({
        event_id: eventId,
        function_name: functionName,
        title,
        caption: caption || null,
        media_url: mediaUrl,
        media_type: mediaType,
        uploaded_by_name:
          uploadedByName || resolved.profile.full_name || 'Studio Team',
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
              'Phase 2 SQL migration (event_decor_updates) has not been executed yet.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to post decor update.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, update: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error creating decor update.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
    };
    const updateId =
      (body.id ?? request.nextUrl.searchParams.get('id') ?? '').trim();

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

    if (!updateId) {
      return NextResponse.json(
        { ok: false, error: 'Decor update ID is required.' },
        { status: 400 }
      );
    }

    const { error } = await resolved.serviceClient
      .from('event_decor_updates')
      .delete()
      .eq('id', updateId)
      .eq('event_id', eventId);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error deleting decor update.' },
      { status: 500 }
    );
  }
}
