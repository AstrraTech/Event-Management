export const site = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'Function Hub Pune',
  tagline: 'Everything you need to plan a function, in one place.',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  launchCitySlug: process.env.NEXT_PUBLIC_LAUNCH_CITY_SLUG || 'pune',
  phone: process.env.NEXT_PUBLIC_PLATFORM_PHONE || '',
  whatsapp: process.env.NEXT_PUBLIC_PLATFORM_WHATSAPP || '',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || '',
  googleFormUrl: process.env.NEXT_PUBLIC_GOOGLE_FORM_URL || '',
  googleFormEmbedUrl: process.env.NEXT_PUBLIC_GOOGLE_FORM_EMBED_URL || '',
  mapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
};

/** Feature flags for the modules intentionally left out of Version 1. */
export const features = {
  booking: process.env.NEXT_PUBLIC_FEATURE_BOOKING === 'true',
  customerAccounts: process.env.NEXT_PUBLIC_FEATURE_CUSTOMER_ACCOUNTS === 'true',
  vendorDashboard: process.env.NEXT_PUBLIC_FEATURE_VENDOR_DASHBOARD === 'true',
};

export const nav = [
  { href: '/venues', label: 'Function halls' },
  { href: '/services', label: 'Services' },
  { href: '/plan', label: 'Plan your function' },
  { href: '/cities', label: 'Cities' },
  { href: '/list-your-business', label: 'List your business' },
];

export const PAGE_SIZE = 12;
