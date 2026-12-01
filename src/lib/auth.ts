import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from '@/lib/session';

export async function getAdmin() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/** Call at the top of every admin page and server action. Middleware is only the first line of defence. */
export async function requireAdmin() {
  const s = await getAdmin();
  if (!s) redirect('/admin/login');
  return s;
}

export async function loginAdmin(email: string, password: string) {
  const user = await db.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Compare against a dummy hash when the user doesn't exist to keep timing similar.
  const hash = user?.passwordHash ?? '$2a$10$CwTycUXWue0Thq9StjUM0uJ8.3o3qZB3x6s8Qz5y2m6x1b7kYb8oC';
  const ok = await bcrypt.compare(password, hash);
  if (!user || !ok) return false;
  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(user.email), sessionCookieOptions);
  return true;
}

export async function logoutAdmin() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
