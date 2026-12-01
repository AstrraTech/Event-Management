import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { saveImage } from '@/lib/storage';
import { isSameOrigin } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  if (!isSameOrigin(req)) return NextResponse.json({ ok: false, error: 'Cross-origin request blocked.' }, { status: 403 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ ok: false, error: 'No file received.' }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, url: await saveImage(file) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Upload failed.' }, { status: 422 });
  }
}
