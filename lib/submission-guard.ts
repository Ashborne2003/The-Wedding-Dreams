export async function runSubmissionGuard(
  bucket: string,
  turnstileToken: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/submissions/guard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bucket, turnstileToken }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        error:
          json.error ||
          'Too many requests. Please wait a few minutes before submitting again, or reach us directly at +91 98712 11995.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}
