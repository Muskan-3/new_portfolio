/** Theme values point at the CSS variables in src/styles/base.css. */
const token = (name) => `var(--${name})`;
const tokens = (...names) =>
  Object.fromEntries(names.map((name) => [name, token(name)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { sm: '576px', md: '768px', lg: '992px', xl: '1280px' },
    extend: {
      colors: {
        ...tokens(
          'bg',
          'bg-2',
          'surface',
          'surface-2',
          'fg',
          'muted',
          'subtle',
          'red',
          'red-strong',
          'teal',
          'blue',
          'amber',
        ),
        border: { DEFAULT: token('border'), strong: token('border-strong') },
      },
      fontFamily: {
        head: token('font-head'),
        body: token('font-body'),
        ui: token('font-ui'),
      },
      fontSize: tokens('h1', 'h2'),
      spacing: {
        gutter: token('gutter'),
        section: token('section-y'),
        header: token('header-h'),
        ticker: token('ticker-h'),
      },
      maxWidth: { container: token('container') },
      borderRadius: { DEFAULT: token('radius'), sm: token('radius-sm') },
      boxShadow: { DEFAULT: token('shadow'), hover: token('shadow-hover') },
      transitionTimingFunction: {
        DEFAULT: token('ease'),
        'in-out': token('ease-in-out'),
      },
      transitionDuration: { DEFAULT: token('dur') },
    },
  },
  plugins: [],
};
