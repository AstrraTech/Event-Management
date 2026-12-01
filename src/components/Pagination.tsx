import Link from 'next/link';

export function Pagination({ page, pages, basePath, params }: { page: number; pages: number; basePath: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== 'page') sp.set(k, v);
    if (p > 1) sp.set('page', String(p));
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link className="btn-outline btn btn-sm" href={href(page - 1)} rel="prev">Previous</Link>}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-ink-mute">…</span>}
          <Link href={href(n)} aria-current={n === page ? 'page' : undefined} className={`grid h-9 min-w-9 place-items-center rounded-full px-3 text-sm font-semibold ${n === page ? 'bg-peacock-600 text-white' : 'border border-line bg-white hover:border-peacock-500'}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link className="btn-outline btn btn-sm" href={href(page + 1)} rel="next">Next</Link>}
    </nav>
  );
}
