import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { MobileNav } from '@/components/MobileNav';
import { nav } from '@/config/site';

export function Header({ onDark = false }: { onDark?: boolean }) {
  return (
    <header className={onDark ? 'relative z-30 bg-peacock-900' : 'sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur'}>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo light={onDark} />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${onDark ? 'text-peacock-100 hover:bg-white/10 hover:text-white' : 'text-ink-soft hover:bg-peacock-50 hover:text-peacock-700'}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/contact" className={`hidden sm:inline-flex btn btn-sm ${onDark ? 'bg-marigold-400 text-ink hover:bg-marigold-300' : 'btn-accent'}`}>Contact us</Link>
          <MobileNav onDark={onDark} />
        </div>
      </div>
    </header>
  );
}
