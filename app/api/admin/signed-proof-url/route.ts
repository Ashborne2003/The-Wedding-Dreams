import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_STORAGE_BUCKET } from '@/lib/supabaseClient';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      urlOrPath?: string;
      accessToken?: string;
    };

    const urlOrPath = (body.urlOrPath ?? '').trim();
    const accessToken = (body.accessToken ?? '').trim();

    if (!urlOrPath) {
      return NextResponse.json(
        { error: 'Missing proof URL or path.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ signedUrl: urlOrPath });
    }

    // Verify caller is an authenticated admin session
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Admin authentication required.' },
        { status: 401 }
      );
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await authClient.auth.getUser(
      accessToken
    );
    if (userErr || !userData?.user) {
      return NextResponse.json(
        { error: 'Invalid or expired admin session.' },
        { status: 401 }
      );
    }

    // Extract storage path if it's a Supabase Storage URL
    const marker = `/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
    const idx = urlOrPath.indexOf(marker);
    const storagePath =
      idx >= 0
        ? decodeURIComponent(urlOrPath.slice(idx + marker.length).split('?')[0])
        : !urlOrPath.startsWith('http') && !urlOrPath.startsWith('data:') && !urlOrPath.startsWith('idb://')
        ? urlOrPath
        : null;

    if (!storagePath) {
      return NextResponse.json({ signedUrl: urlOrPath });
    }

    const signingClient = createClient(
      supabaseUrl,
      serviceKey || anonKey,
      {
        auth: { persistSession: false, autoRefreshToken: false },
        global: serviceKey
          ? undefined
          : { headers: { Authorization: `Bearer ${accessToken}` } },
      }
    );

    const { data: signedData, error: signErr } = await signingClient.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .createSignedUrl(storagePath, 120);

    if (signErr || !signedData?.signedUrl) {
      return NextResponse.json({ signedUrl: urlOrPath });
    }

    return NextResponse.json({ signedUrl: signedData.signedUrl });
  } catch {
    return NextResponse.json(
      { error: 'Unable to generate signed proof URL.' },
      { status: 500 }
    );
  }
}
