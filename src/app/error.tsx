'use client';
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <h1 className="text-3xl">Something went wrong</h1>
        <p className="mt-2 text-ink-soft">We hit an unexpected problem. Please try again — if it continues, contact us.</p>
        <button onClick={reset} className="btn-primary btn mt-6">Try again</button>
      </div>
    </main>
  );
}
