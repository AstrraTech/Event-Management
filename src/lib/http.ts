import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import type { ZodError, ZodType } from 'zod';
import { rateLimit } from '@/lib/ratelimit';

export function jsonOk<T extends object>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function jsonError(message: string, status = 400, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ ok: false, error: message, fieldErrors }, { status });
}

export function zodFieldErrors(err: ZodError) {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
}

export function hashIp(ip: string) {
  return createHash('sha256').update(`${ip}:${process.env.SESSION_SECRET ?? ''}`).digest('hex').slice(0, 24);
}

/** Browsers always send Origin on cross-site POSTs; reject mismatches (basic CSRF protection for JSON endpoints). */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser clients (curl, server-to-server)
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Shared guard for public POST endpoints: origin check → rate limit → JSON parse → zod validate. */
export async function guardedJson<T>(req: Request, schema: ZodType<T>, opts: { name: string; limit: number; windowMs: number }) {
  if (!isSameOrigin(req)) return { error: jsonError('Cross-origin request blocked.', 403) } as const;
  const rl = rateLimit(`${opts.name}:${clientIp(req)}`, opts.limit, opts.windowMs);
  if (!rl.ok) {
    const res = jsonError('Too many requests. Please wait a moment and try again.', 429);
    res.headers.set('Retry-After', String(rl.retryAfter));
    return { error: res } as const;
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { error: jsonError('Invalid JSON body.', 400) } as const;
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { error: jsonError('Please check the highlighted fields.', 422, zodFieldErrors(parsed.error)) } as const;
  return { data: parsed.data, ip: clientIp(req) } as const;
}
