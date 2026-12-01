import type { Metadata, Viewport } from 'next';
import './globals.css';
import { site } from '@/config/site';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — function halls & event services in Pune`, template: `%s | ${site.name}` },
  description: 'Find function halls, caterers, decorators, photographers, makeup artists, DJs and every other service for your wedding or event in Pune — all in one place.',
  openGraph: { type: 'website', siteName: site.name, locale: 'en_IN' },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: '#0F5E6B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Young+Serif&display=swap" rel="stylesheet" />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-marigold-400 focus:px-4 focus:py-2 focus:font-semibold">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
