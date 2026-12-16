/** @type {import('tailwindcss').Config} */
// The same theme the app used with the Tailwind CDN, now built locally so the app works offline.
export default {
  content: ['./index.html', './App.tsx', './index.tsx', './components/**/*.{ts,tsx}', './contexts/**/*.{ts,tsx}', './hooks/**/*.{ts,tsx}', './lib/**/*.ts'],
  theme: {
    extend: {
      colors: {
        'brand-primary': '#14B8A6',
        'brand-primary-light': '#A7F3D0',
        'brand-primary-dark': '#0F766E',
        'brand-background': '#F8FAFC',
        'brand-gray': '#F1F5F9',
        'brand-text': '#1E293B',
        'brand-text-light': '#475569',
        'brand-accent': '#F59E0B',
        'brand-green': '#14B8A6',
        'brand-green-light': '#CCFBF1',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
