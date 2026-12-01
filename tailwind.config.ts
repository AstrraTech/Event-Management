import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#15222C', soft: '#3A4A57', mute: '#6B7A86' },
        peacock: { 50: '#EAF5F6', 100: '#CFE8EB', 200: '#9FD0D6', 500: '#17798A', 600: '#0F5E6B', 700: '#0B4B56', 800: '#093A43', 900: '#062A31' },
        marigold: { 50: '#FFF8E6', 100: '#FFEDBF', 300: '#FAC95A', 400: '#F5B72B', 500: '#EDA10C', 600: '#C98305' },
        bloom: { 50: '#FDEEF2', 100: '#F9D5DF', 500: '#C2385A', 600: '#A52C4B' },
        paper: '#F5F6F3',
        line: '#E1E5E2',
      },
      fontFamily: {
        display: ['"Young Serif"', 'Georgia', 'serif'],
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(21,34,44,.06), 0 8px 24px -12px rgba(21,34,44,.18)',
        lift: '0 2px 4px rgba(21,34,44,.08), 0 18px 40px -16px rgba(11,75,86,.35)',
      },
      keyframes: {
        swing: { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
        rise: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { swing: 'swing 4s ease-in-out infinite', rise: 'rise .5s ease-out both' },
    },
  },
  plugins: [],
};
export default config;
