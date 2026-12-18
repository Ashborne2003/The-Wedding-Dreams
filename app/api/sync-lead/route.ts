import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { syncLeadToGoogleSheet } from '@/lib/syncToGoogleSheet';

interface SyncLeadBody {
  leadId?: string;
  lead?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as SyncLeadBody;
    const leadId = (body.leadId ?? '').trim();
    let rowToSync: Record<string, unknown> | null =
      body.lead && typeof body.lead === 'object' ? { ...body.lead } : null;

    if (leadId) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (supabaseUrl && serviceKey) {
        try {
          const adminClient = createClient(supabaseUrl, serviceKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data } = await adminClient
            .from('crm_leads')
            .select('*')
            .eq('id', leadId)
            .maybeSingle();
          if (data) {
            rowToSync = data as Record<string, unknown>;
          }
        } catch {
          // Non-blocking fallback to body.lead
        }
      }
      if (rowToSync && !rowToSync.id) {
        rowToSync.id = leadId;
      }
    }

    if (!rowToSync) {
      return NextResponse.json(
        { ok: false, skipped: true, error: 'Missing lead payload.' },
        { status: 200 }
      );
    }

    const result = await syncLeadToGoogleSheet(rowToSync);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.warn('[api/sync-lead] Non-blocking sync failure:', err);
    return NextResponse.json(
      { ok: false, skipped: true },
      { status: 200 }
    );
  }
}
