import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  syncBulkLeadsToGoogleSheet,
  syncLeadToGoogleSheet,
} from '@/lib/syncToGoogleSheet';

interface AdminSyncSheetsBody {
  accessToken?: string;
  mode?: 'single' | 'bulk';
  lead?: Record<string, unknown>;
  leads?: Record<string, unknown>[];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as AdminSyncSheetsBody;
    const authHeader = request.headers.get('authorization') ?? '';
    const headerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const accessToken = (body.accessToken ?? headerToken).trim();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && anonKey) {
      if (!accessToken) {
        return NextResponse.json(
          { ok: false, error: 'Admin authentication required.' },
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
          { ok: false, error: 'Invalid or expired admin session.' },
          { status: 401 }
        );
      }
    }

    const mode = body.mode === 'bulk' ? 'bulk' : 'single';

    if (mode === 'bulk') {
      let leadsToSync = Array.isArray(body.leads) ? body.leads : null;

      if (!leadsToSync && supabaseUrl && anonKey) {
        const dbClient = createClient(supabaseUrl, serviceKey || anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: serviceKey
            ? undefined
            : { headers: { Authorization: `Bearer ${accessToken}` } },
        });
        const { data: rows } = await dbClient
          .from('crm_leads')
          .select('*')
          .order('created_at', { ascending: false });
        if (Array.isArray(rows)) {
          leadsToSync = rows as Record<string, unknown>[];
        }
      }

      const result = await syncBulkLeadsToGoogleSheet(leadsToSync ?? []);
      return NextResponse.json(result, { status: 200 });
    }

    if (!body.lead || typeof body.lead !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Missing lead payload for Google Sheets sync.' },
        { status: 400 }
      );
    }

    const result = await syncLeadToGoogleSheet(body.lead);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.warn('[api/admin/sync-sheets] Sync error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to sync with Google Sheets right now.' },
      { status: 200 }
    );
  }
}
