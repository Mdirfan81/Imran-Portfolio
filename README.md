# Mohammed Imran Khan — BIM & VDC portfolio

A single-page, scroll-driven portfolio built to `MIK_Portfolio_Website_Requirements.pdf` (v1.1).
As you scroll, a building is designed, modelled, reviewed in VR, built and completed in the
background film while the real project work sits in the foreground.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
```

## How it's put together (PDF §5)

| Layer | What | Where |
|---|---|---|
| 1 — Scroll film | 5-act pre-rendered film as WebP frames on a canvas, scrubbed by scroll | `src/components/film/` |
| 2 — Real-time 3D | Hero wireframe tower, case-study model viewer, 360° panorama (lazy-loaded) | `src/components/three/` |
| 3 — DOM | All text, cards, nav and forms, always crisp and accessible | `src/components/sections/`, `src/pages/` |

The film maps each act onto the scroll between `[data-act]` markers in `src/pages/Home.tsx`, so it
stays aligned with the sections whatever their height. Act timings are in
`src/components/film/acts.ts`.

## Content

- **Projects**: one file per project in `src/content/projects/<slug>.ts`. The file name is the URL
  (`/projects/<slug>`). New files are picked up automatically, including in the sitemap.
- **Everything else** (profile, metrics, process, journey, toolkit, media): `src/data/site.ts`.
- **Design tokens**: `src/styles/index.css` (`@theme`).
- **Still to confirm with Imran**: see `CONTENT-TODO.md`.

## Media pipeline

Source files live in `src/asserts/` (not bundled). Regenerate the web versions after changing them:

```bash
npm run media    # stills → public/media/*.avif|webp (1920/960 + 9:16 crops), public/og.jpg  (needs Python + Pillow)
npm run frames   # film_preview_720p.mp4 → public/frames/{d,m}/*.webp + manifest.json
```

Add `?debug` to the URL (e.g. `http://localhost:5173/?debug`) to see whether the film is playing,
which act and frame it's on, or why it fell back to stills.

`npm run frames` uses ffmpeg if it's on PATH; otherwise it decodes the video in a local headless
Chrome/Edge, so it needs no extra install. The mobile 9:16 crop pans with the building over time
(`--mkeys`). This only works in the Chrome path; the ffmpeg path uses a fixed `--mcenter`.

## Deploy (Vercel)

`vercel.json` handles SPA routing, long-lived caching for frames and media, and security headers.
Set `SITE_URL` (see `.env.example`) to the canonical domain for Open Graph, sitemap and robots.

Contact is by email, LinkedIn and CV (no phone number is published). There is no contact form, so there's
no backend to configure.

## Deviations from the PDF stack

The PDF specifies Next.js + MDX + Lenis. This build stays on the existing **Vite + React** setup,
because new packages could not be installed in this session:

- Router: a small History-API router with View Transitions (`src/lib/router.tsx`).
- Smooth scroll: a Lenis-style wheel smoother, lerp 0.1, desktop only (`src/lib/smoothScroll.ts`).
- Content: typed `.ts` files instead of MDX, with the same fields as the PDF content model.
- SEO: per-route title, description and JSON-LD are set client-side; the sitemap is generated at build.
  Moving to Next.js later would add server-rendered HTML per case study. The components are framework-agnostic.
