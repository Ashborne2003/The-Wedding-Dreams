import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';

const ROOT_FOUNDER_EMAIL = 'itsmevivek2003@gmail.com';

export type AuditAction =
  | 'APPROVE_PARTNER'
  | 'REJECT_PARTNER'
  | 'CREATE_LISTING'
  | 'UPDATE_LISTING'
  | 'UNPUBLISH_LISTING'
  | 'DELETE_LISTING'
  | 'UPDATE_LEAD_STATUS'
  | 'UPDATE_LEAD_NOTE'
  | 'CREATE_TEAM_MEMBER'
  | 'UPDATE_TEAM_MEMBER'
  | 'DEACTIVATE_TEAM_MEMBER'
  | 'RESET_PASSWORD';

export type AuditEntityType = 'Venue' | 'Vendor' | 'Partner' | 'Lead' | 'Team';

export interface LogAdminActionInput {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId?: string;
  entityName?: string;
  summary?: string;
  before?: unknown;
  after?: unknown;
  details?: Record<string, unknown>;
}

export interface AdminAuditLogEntry {
  id: string;
  created_at: string;
  admin_email: string;
  staff_name: string;
  staff_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  details: Record<string, unknown>;
}

/**
 * Strictly non-blocking fire-and-forget admin audit logger.
 * Automatically resolves the authenticated Supabase user's real `full_name`,
 * `email`, and `role` from `admin_users` — no manual switcher override possible.
 */
export function logAdminAction(input: LogAdminActionInput): void {
  if (typeof window === 'undefined') return;
  if (!isSupabaseConfigured || !supabase) return;

  try {
    void (async () => {
      try {
        const client = supabase;
        if (!client) return;

        const sessionRes = await client.auth.getSession().catch(() => null);
        const user = sessionRes?.data?.session?.user;
        if (!user) return;

        const adminEmail = user.email?.trim() || 'authenticated-admin';
        const isRootFounder = adminEmail.toLowerCase() === ROOT_FOUNDER_EMAIL;

        let staffName =
          (typeof user.user_metadata?.full_name === 'string' &&
            user.user_metadata.full_name.trim()) ||
          adminEmail.split('@')[0] ||
          adminEmail;
        let staffRole = isRootFounder ? 'Founder' : 'Admin';

        try {
          const { data: profileRow } = await client
            .from('admin_users')
            .select('full_name, role')
            .eq('id', user.id)
            .maybeSingle();

          if (profileRow) {
            if (
              typeof profileRow.full_name === 'string' &&
              profileRow.full_name.trim()
            ) {
              staffName = profileRow.full_name.trim();
            }
            if (typeof profileRow.role === 'string' && profileRow.role.trim()) {
              staffRole = isRootFounder ? 'Founder' : profileRow.role.trim();
            }
          }
        } catch {
          // Non-blocking fallback to auth user metadata
        }

        const mergedDetails: Record<string, unknown> = {
          ...(input.details ?? {}),
          staff_name: staffName,
          staff_email: adminEmail,
          staff_role: staffRole,
          ...(input.summary ? { summary: input.summary } : {}),
          ...(input.before !== undefined ? { before: input.before } : {}),
          ...(input.after !== undefined ? { after: input.after } : {}),
        };

        await client.from('admin_audit_logs').insert({
          admin_email: adminEmail,
          action: input.action,
          entity_type: input.entityType,
          entity_id: (input.entityId ?? '').trim(),
          entity_name: (input.entityName ?? '').trim(),
          details: mergedDetails,
        });
      } catch {
        // Silent non-blocking failure
      }
    })();
  } catch {
    // Silent non-blocking failure
  }
}

/**
 * Non-blocking server-side audit logger for API routes using a service-role client.
 */
export async function logServerAdminAction(
  client: SupabaseClient | null,
  input: LogAdminActionInput & { adminEmail: string; staffName?: string }
): Promise<void> {
  if (!client) return;
  try {
    const mergedDetails: Record<string, unknown> = {
      ...(input.details ?? {}),
      staff_name: input.staffName?.trim() || input.adminEmail,
      ...(input.summary ? { summary: input.summary } : {}),
      ...(input.before !== undefined ? { before: input.before } : {}),
      ...(input.after !== undefined ? { after: input.after } : {}),
    };

    await client.from('admin_audit_logs').insert({
      admin_email: input.adminEmail,
      action: input.action,
      entity_type: input.entityType,
      entity_id: (input.entityId ?? '').trim(),
      entity_name: (input.entityName ?? '').trim(),
      details: mergedDetails,
    });
  } catch {
    // Silent non-blocking failure
  }
}

export interface FetchAuditLogsResult {
  logs: AdminAuditLogEntry[];
  tableMissing: boolean;
}

export async function fetchAdminAuditLogs(
  limit = 100
): Promise<FetchAuditLogsResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { logs: [], tableMissing: false };
  }

  try {
    const { data, error } = await supabase
      .from('admin_audit_logs')
      .select(
        'id, created_at, admin_email, action, entity_type, entity_id, entity_name, details'
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      const msg = (error.message || '').toLowerCase();
      const missing =
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('admin_audit_logs') ||
        msg.includes('does not exist');
      return { logs: [], tableMissing: missing };
    }

    const rows = Array.isArray(data) ? data : [];
    const logs: AdminAuditLogEntry[] = rows.map((row) => {
      const details =
        row.details && typeof row.details === 'object'
          ? (row.details as Record<string, unknown>)
          : {};
      const adminEmail = String(row.admin_email ?? '');
      const rawStaff = details.staff_name;
      const staffName =
        typeof rawStaff === 'string' && rawStaff.trim()
          ? rawStaff.trim()
          : adminEmail || 'Admin';
      const rawRole = details.staff_role;
      const staffRole =
        typeof rawRole === 'string' && rawRole.trim()
          ? rawRole.trim()
          : adminEmail.toLowerCase() === ROOT_FOUNDER_EMAIL
            ? 'Founder'
            : 'Staff';

      return {
        id: String(row.id ?? ''),
        created_at: String(row.created_at ?? new Date().toISOString()),
        admin_email: adminEmail,
        staff_name: staffName,
        staff_role: staffRole,
        action: String(row.action ?? ''),
        entity_type: String(row.entity_type ?? ''),
        entity_id: String(row.entity_id ?? ''),
        entity_name: String(row.entity_name ?? ''),
        details,
      };
    });

    return { logs, tableMissing: false };
  } catch {
    return { logs: [], tableMissing: false };
  }
}

export async function pruneAdminAuditLogs(
  olderThanDays = 90
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  try {
    const cutoff = new Date(
      Date.now() - Math.max(1, olderThanDays) * 24 * 60 * 60 * 1000
    ).toISOString();
    const { error } = await supabase
      .from('admin_audit_logs')
      .delete()
      .lt('created_at', cutoff);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to prune logs.',
    };
  }
}
