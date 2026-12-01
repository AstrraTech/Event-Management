import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/AdminForms';
import { LogoMark } from '@/components/Logo';
import { getAdmin } from '@/lib/auth';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (await getAdmin()) redirect('/admin');
  return (
    <div className="card w-full max-w-sm p-7">
      <LogoMark className="h-11 w-11" />
      <h1 className="mt-4 text-2xl">Admin sign in</h1>
      <p className="mb-5 mt-1 text-sm text-ink-soft">Manage vendors, halls, verification and enquiries.</p>
      <LoginForm />
    </div>
  );
}
