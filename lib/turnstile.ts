export async function verifyTurnstileToken(
  token?: string | null,
  remoteIp?: string | null
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY ?? '').trim();
  const siteKey = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '').trim();

  // Graceful fallback in local dev or when Turnstile keys are not configured
  if (!secretKey || !siteKey) {
    return { ok: true, skipped: true };
  }

  const cleanToken = (token ?? '').trim();
  if (!cleanToken) {
    return {
      ok: false,
      error: 'Please complete the security verification check and try again.',
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', cleanToken);
    if (remoteIp && remoteIp !== 'local-unknown') {
      formData.append('remoteip', remoteIp);
    }

    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: 'Security verification service unavailable. Please retry.',
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: 'Security verification failed. Please refresh and try again.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not verify security challenge. Please retry.',
    };
  }
}
