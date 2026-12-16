# Muskan Shrivastava — Portfolio

**Live:** [muskanshrivastava.me](https://muskanshrivastava.me)

A responsive, single-page portfolio built with React 18, strict TypeScript,
Vite, Tailwind CSS, GSAP/ScrollTrigger, Lenis, vanilla-tilt, and React Three
Fiber (the skills orbit only; it is lazy-loaded on capable devices). The site is
static and can be deployed to Vercel, Netlify, or GitHub Pages.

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
- The hero uses three transparent cutouts in
  [`public/images/`](./public/images/) (`portrait-cutout`, `torus-cutout`,
  `blob-cutout`; `.png` source and `.webp` fallback). Browsers load the
  responsive AVIF copies in `public/images/opt/`. After replacing an image,
  rebuild them: `npm i --no-save sharp && node scripts/images.mjs`.
  The eight
  optimized project screenshots are in the same folder.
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

## Performance

- `node scripts/perf-measure.mjs --url=http://localhost:4173` measures a
  `npm run preview` build: vitals, bytes, long tasks, dropped frames. Keep the
  laptop plugged in; battery saver caps Chromium at 30fps.
- The sections below the hero are one lazy chunk (`BelowFold.tsx`), and
  off-screen sections skip rendering (`content-visibility`, sized exactly in
  `lib/motion.ts`).
- Lite mode (`lib/lite.ts`) drops parallax, spotlight and blur on Save-Data or
  when the first 60 frames after the loader average under 40fps.

## Design system and motion

- Colour, spacing, type and motion tokens for both themes live in
  [`src/styles/base.css`](./src/styles/base.css); the 3D scene uses the same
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

## Contact form setup

The form posts to [`api/contact.ts`](./api/contact.ts), a Vercel serverless
function that emails each enquiry with [Resend](https://resend.com). It
validates on the server, drops honeypot hits, needs 3s of fill time, allows 3
messages per IP per 10 minutes (in memory, per instance) and only accepts
requests from the live site or localhost.

1. Create a free Resend account, then **API Keys → Create API Key**
   (sending access is enough). Copy the `re_...` key.
2. In Vercel: **Project → Settings → Environment Variables**, add
   `RESEND_API_KEY` (the key) and `CONTACT_TO_EMAIL` (where mail should land).
   Apply to Production and Preview, then **redeploy**; variables only reach new
   deployments.
3. Mail is sent from `onboarding@resend.dev`, which Resend only lets deliver to
   the email address you signed up with. To send to any address, verify your
   own domain in Resend and change `from` in `api/contact.ts`.
4. Locally: copy `.env.example` to `.env.local`, fill both values, then run
   `npx vercel dev` (it serves the site and `/api/contact` together; plain
   `npm run dev` has no API). Sign in and link the project when prompted.

Also add any new production domain to `ALLOWED_ORIGINS` in `api/contact.ts`.

## Notes and TODOs

- Dark theme is the default; the selected theme is saved in local storage.
- The hero is plain DOM and CSS (cutout images, no WebGL). Its entrance plays
  once after the loader; one scrubbed ScrollTrigger timeline (from 768px up,
  no pinning) moves the teal shape, portrait, torus and blob. Lenis runs only
  from 1025px up on mouse devices. There is no WebGL. Reduced
  motion turns off the scrub, idle loops, marquee, cursor and smooth scrolling.
- Replace `public/resume.pdf` with the actual resume.
- Connect the contact form and supply its Formspree/EmailJS endpoint, service
  ID, and key as required.
- Verify the Folklane GitHub URL if it should not reuse the Excel workshop
  repository.
- The hero portrait is cropped to head and shoulders from a 864px-wide
  source. A larger source would look sharper on very wide screens.
- Fonts (Sora, Urbanist) are self-hosted through Fontsource with `font-display: swap`.
