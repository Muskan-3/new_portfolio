# Muskan Shrivastava — Portfolio

**Live:** [muskanshrivastava.me](https://muskanshrivastava.me)

A responsive, single-page portfolio built with React 18, strict TypeScript,
Vite, Tailwind CSS, GSAP/ScrollTrigger, Lenis, and React Three Fiber. The
WebGL scene is lazy-loaded on capable devices; the site is static and can be
deployed to Vercel, Netlify, or GitHub Pages.

## Requirements and local development

- Node.js 20 or newer
- npm

```bash
npm install
npm run dev
```

## Content and assets

- Edit the typed portfolio content, skills, roles, project URLs, and contact
  details in [`src/data/portfolio.ts`](./src/data/portfolio.ts).
- The hero portrait is [`public/profile.png`](./public/profile.png), sourced
  from the live portfolio. The eight optimized project screenshots are in
  [`public/images/`](./public/images/).
- Replace [`public/resume.pdf`](./public/resume.pdf) with the current resume.
  The resume URL on the source portfolio currently returns 404; the local PDF
  is only a placeholder so the download action works until the real file is
  supplied.
- Project Live and GitHub URLs are populated from the source portfolio. The
  Folklane GitHub URL currently matches the Excel workshop repository, so
  verify it if that reuse is not intentional.
- The contact form validates and shows a local confirmation but does not send
  messages. Connect Formspree or EmailJS in
  [`src/components/sections/Contact.tsx`](./src/components/sections/Contact.tsx)
  and provide the required endpoint/service ID and key.

## Quality checks

```bash
npm run test
npm run lint
npm run build
npm run shots   # needs `npm run dev` running on port 5173
```

`npm run shots` saves screenshots to `screenshots/` at five widths in both
themes and reports overflow, overlap, clipped text, small touch targets and
console messages. Run `npx playwright install chromium` once beforehand.

## Design system and motion

- Colour, spacing, type and motion tokens for both themes live in
  [`src/styles/base.css`](./src/styles/base.css); the 3D scene uses the same
  palette from [`src/three/palette.ts`](./src/three/palette.ts).
- Shared building blocks: `Container`, `SectionHeader` (numbered eyebrow),
  `Button`/`ButtonLink` (rolling label), `ArrowCircle`, one `.card` style.
- All scroll motion is in [`src/lib/motion.ts`](./src/lib/motion.ts): add
  `data-split` to a heading, `data-anim="up|left|right"` to a block,
  `data-parallax` to an image wrapper, `data-tilt` or `data-magnetic` to an
  element. Content is visible without JavaScript and with reduced motion.
- Lenis smooth scrolling is synced to GSAP's ticker in
  [`src/lib/lenis.ts`](./src/lib/lenis.ts).

## Deployment

### Vercel

Import the repository, select the Vite preset, set the build command to
`npm run build`, and the output directory to `dist`.

### Netlify

Create a site from the repository, set the build command to `npm run build`,
and publish directory to `dist`.

### GitHub Pages

Set Vite's `base` option in `vite.config.ts` to the repository path when
publishing from a project subpath. Static asset paths resolve against Vite's
base URL. Build with `npm run build` and publish the contents of `dist/`.

## Notes and TODOs

- Dark theme is the default; the selected theme is saved in local storage.
- WebGL is lazy-loaded only on wide, mouse-driven devices with more than four
  cores; others get CSS shapes. Reduced motion disables WebGL, smooth scrolling
  and the ticker animation.
- Replace `public/resume.pdf` with the actual resume.
- Connect the contact form and supply its Formspree/EmailJS endpoint, service
  ID, and key as required.
- Verify the Folklane GitHub URL if it should not reuse the Excel workshop
  repository.
- Replace `profile.png` (and `profile.webp`) with a transparent cutout at
  least 1200px tall, then remove the circular mask on `.portrait-photo` in
  `src/styles/hero.css`. Regenerate `public/og-image.jpg` if the photo changes.
- Fonts (Sora, Urbanist) are self-hosted through Fontsource with `font-display: swap`.
