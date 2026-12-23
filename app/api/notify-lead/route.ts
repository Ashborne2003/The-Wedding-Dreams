import { NextRequest, NextResponse } from 'next/server';

interface NotifyLeadPayload {
  name?: string;
  phone?: string;
  email?: string;
  inquiryType?: string;
  location?: string;
  budgetRange?: string;
  eventDate?: string;
  summary?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as NotifyLeadPayload;
    const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
    const adminEmail = (process.env.ADMIN_NOTIFICATION_EMAIL ?? '').trim();

    if (!apiKey || !adminEmail) {
      console.info(
        '[notify-lead] RESEND_API_KEY or ADMIN_NOTIFICATION_EMAIL not configured; skipping email alert.'
      );
      return NextResponse.json({ skipped: true }, { status: 200 });
    }

    const name = escapeHtml(body.name?.trim() || 'New Inquiry');
    const phone = escapeHtml(body.phone?.trim() || 'Not provided');
    const email = escapeHtml(body.email?.trim() || 'Not provided');
    const inquiryType = escapeHtml(body.inquiryType?.trim() || 'Website Lead');
    const location = escapeHtml(body.location?.trim() || 'Not specified');
    const budgetRange = escapeHtml(
      body.budgetRange?.trim() || 'Not specified'
    );
    const eventDate = escapeHtml(body.eventDate?.trim() || 'Flexible');
    const summary = escapeHtml(body.summary?.trim() || '—').replace(
      /\n/g,
      '<br />'
    );

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
      request.nextUrl.origin ||
      'https://theweddingdreams.in';
    const adminPortalUrl = `${origin}/atelier-control`;

    const html = `
      <div style="background:#FBF7F0;padding:32px 20px;font-family:Georgia,serif;color:#1E1614;">
        <div style="max-width:600px;margin:0 auto;background:#FFFDF9;border:1px solid #C59B27;border-radius:16px;overflow:hidden;">
          <div style="background:#7A1620;padding:22px 28px;color:#FBF7F0;">
            <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#F3DF99;">
              The Wedding Dreams® · New Atelier Lead
            </p>
            <h1 style="margin:6px 0 0;font-size:24px;font-weight:normal;">
              ${inquiryType}: ${name}
            </h1>
          </div>
          <div style="padding:24px 28px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;">
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="padding:6px 0;color:#5C4F47;width:140px;">Name</td><td style="padding:6px 0;font-weight:600;">${name}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Phone / WhatsApp</td><td style="padding:6px 0;font-weight:600;">${phone}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Email</td><td style="padding:6px 0;">${email}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Inquiry Type</td><td style="padding:6px 0;">${inquiryType}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Destination</td><td style="padding:6px 0;">${location}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Event Date</td><td style="padding:6px 0;">${eventDate}</td></tr>
              <tr><td style="padding:6px 0;color:#5C4F47;">Budget / Tier</td><td style="padding:6px 0;">${budgetRange}</td></tr>
            </table>
            <div style="margin-top:16px;padding:14px 16px;background:#F3EBE0;border-radius:10px;">
              <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#7A1620;font-weight:600;">Summary Details</p>
              <p style="margin:0;font-size:13px;color:#1E1614;">${summary}</p>
            </div>
            <div style="margin-top:22px;text-align:center;">
              <a href="${adminPortalUrl}" style="display:inline-block;padding:12px 24px;background:#7A1620;color:#FBF7F0;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">
                Open Atelier Control CRM
              </a>
            </div>
          </div>
        </div>
      </div>
    `;

    const fromAddress =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      'The Wedding Dreams® <onboarding@resend.dev>';

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [adminEmail],
        subject: `[TWD Lead] ${inquiryType} — ${body.name?.trim() || 'New Inquiry'}`,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => '');
      console.warn('[notify-lead] Resend API returned non-OK:', resendRes.status, errText);
      return NextResponse.json({ ok: false, skipped: true }, { status: 200 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.warn('[notify-lead] Non-blocking notification error:', err);
    return NextResponse.json({ ok: false, skipped: true }, { status: 200 });
  }
}
