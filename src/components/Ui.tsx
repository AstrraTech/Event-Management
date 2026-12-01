import Link from 'next/link';
import { cn } from '@/lib/utils';

export function PageHero({ title, intro, children, crumbs }: { title: string; intro?: string; children?: React.ReactNode; crumbs?: Array<{ href?: string; label: string }> }) {
  return (
    <section className="border-b border-line bg-white">
      <div className="container-page py-10 sm:py-14">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-mute">
            <ol className="flex flex-wrap items-center gap-1.5">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {c.href ? <Link href={c.href} className="hover:text-peacock-700 hover:underline">{c.label}</Link> : <span aria-current="page" className="text-ink-soft">{c.label}</span>}
                  {i < crumbs.length - 1 && <span aria-hidden>/</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="max-w-3xl text-3xl leading-tight text-ink sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg">{intro}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function Section({ title, intro, action, children, className }: { title?: string; intro?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('container-page mt-14 sm:mt-20', className)}>
      {(title || action) && (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            {title && <h2 className="text-2xl text-ink sm:text-3xl">{title}</h2>}
            {intro && <p className="mt-2 max-w-2xl text-ink-soft">{intro}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="card mx-auto max-w-xl p-8 text-center">
      <h3 className="font-display text-xl text-ink">{title}</h3>
      <p className="mt-2 text-ink-soft">{body}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="label">{label}{required && <span className="text-bloom-500"> *</span>}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-mute">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-medium text-bloom-600">{error}</span>}
    </label>
  );
}
