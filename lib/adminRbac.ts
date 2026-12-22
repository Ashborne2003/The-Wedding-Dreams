import type { NextRequest } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const ADMIN_ROLES = [
  'Founder',
  'Owner',
  'Manager',
  'HR',
  'Sales',
  'Operations',
  'Custom',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface AdminPermissions {
  leads: boolean;
  venues: boolean;
  vendors: boolean;
  partners: boolean;
  careers: boolean;
  activity_log: boolean;
  team: boolean;
  can_export_csv: boolean;
  can_delete: boolean;
  only_assigned_leads: boolean;
}

export interface AdminUserProfile {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  permissions: AdminPermissions;
  is_active: boolean;
  created_at?: string;
  isFallbackFounder?: boolean;
}

export const FULL_ACCESS_PERMISSIONS: AdminPermissions = {
  leads: true,
  venues: true,
  vendors: true,
  partners: true,
  careers: true,
  activity_log: true,
  team: true,
  can_export_csv: true,
  can_delete: true,
  only_assigned_leads: false,
};

export const DEFAULT_PERMISSIONS_BY_ROLE: Record<AdminRole, AdminPermissions> =
  {
    Founder: { ...FULL_ACCESS_PERMISSIONS },
    Owner: { ...FULL_ACCESS_PERMISSIONS },
    Manager: {
      leads: true,
      venues: true,
      vendors: true,
      partners: true,
      careers: true,
      activity_log: true,
      team: true,
      can_export_csv: true,
      can_delete: false,
      only_assigned_leads: false,
    },
    HR: {
      leads: false,
      venues: false,
      vendors: false,
      partners: false,
      careers: true,
      activity_log: false,
      team: false,
      can_export_csv: false,
      can_delete: false,
      only_assigned_leads: false,
    },
    Sales: {
      leads: true,
      venues: true,
      vendors: true,
      partners: false,
      careers: false,
      activity_log: false,
      team: false,
      can_export_csv: false,
      can_delete: false,
      only_assigned_leads: true,
    },
    Operations: {
      leads: true,
      venues: true,
      vendors: true,
      partners: true,
      careers: false,
      activity_log: false,
      team: false,
      can_export_csv: false,
      can_delete: false,
      only_assigned_leads: false,
    },
    Custom: {
      leads: true,
      venues: true,
      vendors: true,
      partners: true,
      careers: true,
      activity_log: false,
      team: false,
      can_export_csv: false,
      can_delete: false,
      only_assigned_leads: false,
    },
  };

export function normalizeAdminRole(raw: unknown): AdminRole {
  if (typeof raw === 'string') {
    const matched = ADMIN_ROLES.find(
      (r) => r.toLowerCase() === raw.trim().toLowerCase()
    );
    if (matched) return matched;
  }
  return 'Custom';
}

export function normalizePermissions(
  raw: unknown,
  role: AdminRole = 'Custom'
): AdminPermissions {
  const base = DEFAULT_PERMISSIONS_BY_ROLE[role];
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  return {
    leads: typeof obj.leads === 'boolean' ? obj.leads : base.leads,
    venues: typeof obj.venues === 'boolean' ? obj.venues : base.venues,
    vendors: typeof obj.vendors === 'boolean' ? obj.vendors : base.vendors,
    partners: typeof obj.partners === 'boolean' ? obj.partners : base.partners,
    careers: typeof obj.careers === 'boolean' ? obj.careers : base.careers,
    activity_log:
      typeof obj.activity_log === 'boolean'
        ? obj.activity_log
        : base.activity_log,
    team: typeof obj.team === 'boolean' ? obj.team : base.team,
    can_export_csv:
      typeof obj.can_export_csv === 'boolean'
        ? obj.can_export_csv
        : base.can_export_csv,
    can_delete:
      typeof obj.can_delete === 'boolean' ? obj.can_delete : base.can_delete,
    only_assigned_leads:
      typeof obj.only_assigned_leads === 'boolean'
        ? obj.only_assigned_leads
        : base.only_assigned_leads,
  };
}

export function canManageTeam(profile: AdminUserProfile): boolean {
  if (!profile.is_active) return false;
  return (
    profile.role === 'Founder' ||
    profile.role === 'Owner' ||
    profile.role === 'Manager' ||
    profile.permissions.team
  );
}

export function extractBearerToken(
  request: NextRequest,
  fallbackToken?: string
): string {
  const authHeader = request.headers.get('authorization') ?? '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const headerTok = authHeader.slice(7).trim();
    if (headerTok) return headerTok;
  }
  return (fallbackToken ?? '').trim();
}

export function createServiceSupabaseClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return null;
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function resolveAdminCaller(
  request: NextRequest,
  fallbackToken?: string
): Promise<
  | { ok: true; profile: AdminUserProfile; serviceClient: SupabaseClient | null }
  | { ok: false; status: number; error: string }
> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceClient = createServiceSupabaseClient();

  if (!supabaseUrl || !anonKey) {
    return {
      ok: true,
      serviceClient,
      profile: {
        id: 'local-founder',
        email: 'founder@theweddingdreams.in',
        full_name: 'Founder (Local)',
        role: 'Founder',
        permissions: { ...FULL_ACCESS_PERMISSIONS },
        is_active: true,
        isFallbackFounder: true,
      },
    };
  }

  const accessToken = extractBearerToken(request, fallbackToken);
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      error: 'Admin authentication required.',
    };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userErr } =
    await authClient.auth.getUser(accessToken);

  if (userErr || !userData?.user) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired admin session.',
    };
  }

  const authUser = userData.user;
  const metaRole =
    typeof authUser.user_metadata?.role === 'string'
      ? authUser.user_metadata.role.trim().toLowerCase()
      : '';
  const appRole =
    typeof authUser.app_metadata?.role === 'string'
      ? authUser.app_metadata.role.trim().toLowerCase()
      : '';
  const isPrimaryFounderEmail =
    (authUser.email ?? '').trim().toLowerCase() === 'itsmevivek2003@gmail.com';

  const dbClient =
    serviceClient ??
    createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });

  // Prioritize admin_users & primary Founder check BEFORE client metadata checks.
  try {
    const { data: row, error: rowErr } = await dbClient
      .from('admin_users')
      .select('id, email, full_name, role, permissions, is_active, created_at')
      .eq('id', authUser.id)
      .maybeSingle();

    if (rowErr || !row) {
      if (!isPrimaryFounderEmail) {
        if (metaRole === 'client' || appRole === 'client') {
          return {
            ok: false,
            status: 403,
            error: 'Client accounts cannot access Atelier Control.',
          };
        }

        // Extra defense: block if this auth user already exists in client_profiles
        const { data: clientProfileRow } = await dbClient
          .from('client_profiles')
          .select('id')
          .eq('id', authUser.id)
          .maybeSingle()
          .then(
            (r) => r,
            () => ({ data: null })
          );

        if (clientProfileRow) {
          return {
            ok: false,
            status: 403,
            error: 'Client accounts cannot access Atelier Control.',
          };
        }
      }

      return {
        ok: true,
        serviceClient,
        profile: {
          id: authUser.id,
          email: authUser.email ?? '',
          full_name:
            (typeof authUser.user_metadata?.full_name === 'string' &&
              authUser.user_metadata.full_name.trim()) ||
            authUser.email ||
            'Founder',
          role: 'Founder',
          permissions: { ...FULL_ACCESS_PERMISSIONS },
          is_active: true,
          isFallbackFounder: true,
        },
      };
    }

    const role = normalizeAdminRole(row.role);
    return {
      ok: true,
      serviceClient,
      profile: {
        id: String(row.id),
        email: String(row.email ?? authUser.email ?? ''),
        full_name: String(row.full_name ?? authUser.email ?? 'Team Member'),
        role,
        permissions: normalizePermissions(row.permissions, role),
        is_active: row.is_active !== false,
        created_at: row.created_at ? String(row.created_at) : undefined,
        isFallbackFounder: false,
      },
    };
  } catch {
    return {
      ok: true,
      serviceClient,
      profile: {
        id: authUser.id,
        email: authUser.email ?? '',
        full_name: authUser.email || 'Founder',
        role: 'Founder',
        permissions: { ...FULL_ACCESS_PERMISSIONS },
        is_active: true,
        isFallbackFounder: true,
      },
    };
  }
}
