import Link from 'next/link';
import { getAdmin } from '@/lib/auth';
import { logoutAction } from '@/app/admin/actions';
import { LogoMark } from '@/components/Logo';
import { site } from '@/config/site';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Admin', template: '%s | Admin' }, robots: { index: false, follow: false } };

const links = [
  ['/admin', 'Dashboard'], ['/admin/applications', 'Applications'], ['/admin/listings', 'Listings'], ['/admin/verification', 'Verification'], ['/admin/enquiries', 'Enquiries'],
  ['/admin/categories', 'Categories'], ['/admin/locations', 'Locations'], ['/admin/event-types', 'Event types'],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) return <main id="main" className="grid min-h-screen place-items-center bg-paper p-4">{children}</main>;
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <Link href="/admin" className="flex items-center gap-2 font-display text-lg"><LogoMark className="h-8 w-8" /> {site.name} <span className="rounded-full bg-marigold-100 px-2 py-0.5 font-sans text-xs font-semibold text-marigold-600">Admin</span></Link>
          <nav aria-label="Admin" className="flex flex-1 flex-wrap gap-1">
            {links.map(([h, l]) => <Link key={h} href={h} className="rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-peacock-50 hover:text-peacock-700">{l}</Link>)}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/" target="_blank" className="text-peacock-700 hover:underline">View site</Link>
            <span className="hidden text-ink-mute sm:inline">{admin.email}</span>
            <form action={logoutAction}><button className="btn-outline btn btn-sm">Sign out</button></form>
          </div>
        </div>
      </header>
      <main id="main" className="container-page py-8">{children}</main>
    </div>
  );
}
