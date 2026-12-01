import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const ALLOWED: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 5 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

/** Validates (size + real file signature, not just the declared type) and stores an image. Returns its public URL. */
export async function saveImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('Image is larger than 5 MB.');
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !ALLOWED[type]) throw new Error('Only JPG, PNG or WebP images are allowed.');
  const name = `${Date.now()}-${randomBytes(5).toString('hex')}.${ALLOWED[type]}`;

  if (process.env.STORAGE_DRIVER === 'supabase') {
    const base = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'listing-images';
    if (!base || !key) throw new Error('Supabase storage is selected but SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are missing.');
    const res = await fetch(`${base}/storage/v1/object/${bucket}/${name}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': type, 'x-upsert': 'false' },
      body: new Uint8Array(buf),
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status}). Check the bucket exists and is public.`);
    return `${base}/storage/v1/object/public/${bucket}/${name}`;
  }

  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}
