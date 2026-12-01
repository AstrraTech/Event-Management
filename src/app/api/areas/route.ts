import { NextResponse } from 'next/server';
import { getAreasForCity } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get('city');
  if (!city) return NextResponse.json({ ok: false, error: 'city is required' }, { status: 400 });
  return NextResponse.json({ ok: true, areas: await getAreasForCity(city) });
}
