'use client';
export type ApiResult<T = Record<string, unknown>> = { ok: true } & T | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => null);
    if (data && typeof data === 'object' && 'ok' in data) return data as ApiResult<T>;
    return { ok: false, error: 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, error: 'Network problem. Check your connection and try again.' };
  }
}
