import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  DUPLICATE_PARTNER_ERROR,
  normalizeBusinessName,
  normalizeCity,
  normalizeEmail,
  normalizeMapsUrl,
  normalizePhone10,
} from '@/lib/partner-dedupe';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      businessName?: string;
      city?: string;
      phone?: string;
      email?: string;
      googleMapsLink?: string;
    };

    const targetPhone = normalizePhone10(body.phone);
    const targetEmail = normalizeEmail(body.email);
    const targetName = normalizeBusinessName(body.businessName);
    const targetCity = normalizeCity(body.city);
    const targetMaps = normalizeMapsUrl(body.googleMapsLink);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ duplicate: false });
    }

    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [appsRes, venuesRes, vendorsRes] = await Promise.all([
      client
        .from('partner_applications')
        .select('id, business_name, location, phone, email, status, media')
        .neq('status', 'Rejected'),
      client.from('venues').select('id, name, location, media'),
      client.from('vendors').select('id, name, location'),
    ]);

    const isMatch = (): boolean => {
      if (Array.isArray(appsRes.data)) {
        for (const row of appsRes.data) {
          if (targetPhone && normalizePhone10(row.phone) === targetPhone) {
            return true;
          }
          if (targetEmail && normalizeEmail(row.email) === targetEmail) {
            return true;
          }
          if (
            targetName &&
            targetCity &&
            normalizeBusinessName(row.business_name) === targetName &&
            normalizeCity(row.location) === targetCity
          ) {
            return true;
          }
          if (targetMaps && row.media && typeof row.media === 'object') {
            const mediaObj = row.media as Record<string, unknown>;
            const venueDetails = mediaObj.venueOnboardingDetails as
              | Record<string, unknown>
              | undefined;
            const existingMaps = normalizeMapsUrl(
              typeof venueDetails?.googleMapsLink === 'string'
                ? venueDetails.googleMapsLink
                : ''
            );
            if (existingMaps && existingMaps === targetMaps) {
              return true;
            }
          }
        }
      }

      if (targetName && targetCity && Array.isArray(venuesRes.data)) {
        for (const v of venuesRes.data) {
          if (
            normalizeBusinessName(v.name) === targetName &&
            normalizeCity(v.location) === targetCity
          ) {
            return true;
          }
        }
      }

      if (targetName && targetCity && Array.isArray(vendorsRes.data)) {
        for (const v of vendorsRes.data) {
          if (
            normalizeBusinessName(v.name) === targetName &&
            normalizeCity(v.location) === targetCity
          ) {
            return true;
          }
        }
      }

      return false;
    };

    if (isMatch()) {
      return NextResponse.json({
        duplicate: true,
        message: DUPLICATE_PARTNER_ERROR,
      });
    }

    return NextResponse.json({ duplicate: false });
  } catch {
    return NextResponse.json({ duplicate: false });
  }
}
