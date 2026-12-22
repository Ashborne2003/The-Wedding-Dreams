import type { NextRequest } from 'next/server';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  AdminUserProfile,
  createServiceSupabaseClient,
  extractBearerToken,
} from '@/lib/adminRbac';

export function canManageClientsPortal(profile: AdminUserProfile): boolean {
  if (!profile.is_active) return false;
  return (
    profile.role === 'Founder' ||
    profile.role === 'Owner' ||
    profile.role === 'Manager' ||
    profile.role === 'Operations'
  );
}

export async function resolveClientCaller(
  request: NextRequest,
  fallbackToken?: string
): Promise<
  | {
      ok: true;
      user: User;
      dbClient: SupabaseClient;
      serviceClient: SupabaseClient | null;
    }
  | { ok: false; status: number; error: string }
> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return {
      ok: false,
      status: 500,
      error: 'Supabase environment variables are not configured.',
    };
  }

  const accessToken = extractBearerToken(request, fallbackToken);
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required. Please sign in to continue.',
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
      error: 'Invalid or expired session. Please sign in again.',
    };
  }

  const serviceClient = createServiceSupabaseClient();
  const dbClient =
    serviceClient ??
    createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });

  return {
    ok: true,
    user: userData.user,
    dbClient,
    serviceClient,
  };
}

export function isMissingRelationError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}
