'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { nav } from '@/config/site';

export function MobileNav({ onDark }: { onDark?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`grid h-10 w-10 place-items-center rounded-full ${onDark ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-peacock-50'}`}>
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      {open && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-white p-5" role="dialog" aria-label="Menu">
          <ul className="space-y-1">
            {[...nav, { href: '/about', label: 'About us' }, { href: '/contact', label: 'Contact us' }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3.5 text-lg font-medium text-ink hover:bg-peacock-50">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
