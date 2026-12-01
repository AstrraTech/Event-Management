import Link from 'next/link';
import { Header } from '@/components/Header';

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
        <div>
          <p className="font-display text-6xl text-peacock-600">404</p>
          <h1 className="mt-3 text-3xl">We couldn't find that page</h1>
          <p className="mt-2 text-ink-soft">The listing may have been removed or the link is incorrect.</p>
          <div className="mt-6 flex justify-center gap-2"><Link href="/" className="btn-primary btn">Go home</Link><Link href="/venues" className="btn-outline btn">Browse halls</Link></div>
        </div>
      </main>
    </>
  );
}
