/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { sm: '576px', md: '768px', lg: '992px', xl: '1280px' },
    extend: {
      colors: {
        accent: 'var(--red)',
        teal: 'var(--teal)',
        background: 'var(--bg)',
        foreground: 'var(--fg)',
        muted: 'var(--muted)',
        card: 'var(--surface-1)',
      },
    },
  },
  plugins: [],
};
