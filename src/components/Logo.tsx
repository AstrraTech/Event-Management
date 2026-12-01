import Link from 'next/link';
import { site } from '@/config/site';

/** Torana (doorway garland) mark: an arch with hanging marigold beads. */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0F5E6B" />
      <path d="M7 12 Q20 4 33 12" fill="none" stroke="#F5B72B" strokeWidth="2.2" strokeLinecap="round" />
      {[9, 14.5, 20, 25.5, 31].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={i === 2 ? 8.2 : i % 2 ? 10 : 11} x2={x} y2={i === 2 ? 17 : 16} stroke="#9FD0D6" strokeWidth="1" />
          <circle cx={x} cy={i === 2 ? 21 : 19.5} r={3.1} fill={i === 2 ? '#C2385A' : '#F5B72B'} />
        </g>
      ))}
      <path d="M11 33h18" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <LogoMark />
      <span className={`font-display text-lg leading-none ${light ? 'text-white' : 'text-ink'}`}>{site.name}</span>
    </Link>
  );
}
