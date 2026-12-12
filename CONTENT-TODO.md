# Content still to confirm before launch

From PDF §2 "Fix before launch" and §11 "Open questions". Edit the files named in each item.

## Blocking

- [ ] **CV PDF**: add `public/cv.pdf`. Until it is there, every CV button says "Request CV" and opens an email instead. Add the file and rebuild: the buttons switch to "Download CV" by themselves.
- [ ] **Client permissions**: which projects can be shown, and at what detail? Elysium / Stargate is set
      `confidential: true` (no model or drawings, confidential note). Change it in
      `src/content/projects/elysium-stargate.ts` once approved.
- [ ] **Contact details**: the site shows email `mdimrankhan7411@gmail.com` and
      `linkedin.com/in/mdimran-khan` (resume). The deck has `linkedin.com/in/md-imran-khan`.
      Confirm in `src/data/site.ts`. No phone number is shown.
- [ ] **Domain**: set `SITE_URL` in Vercel (currently defaults to `https://mdimrankhan.com`).

## Facts that differ between sources

- [ ] Kolshet: 4 towers (resume) or 5 (deck)? The site avoids a count ("towers up to 60 storeys").
- [ ] 120 Sky Height: 1 tower (resume) or 2 (deck)? The site uses 2 in the parametric model and schematic.
- [ ] Project years: Arth projects are shown as "2022–25". Hong Kah and Shura Island have no year ("—").
- [ ] Rustomjee Crescent "18 storeys" and Stargate "200 MW" came from the previous site copy; confirm.
- [ ] Case-study text (Challenge / What I did / Outcome) was rewritten from the deck and resume.
      Imran should review each one for accuracy.

## Assets still missing (PDF §12)

- [ ] Real project images and drawings, re-exported at 2560 px or larger: add them to `src/asserts/`,
      add them to `scripts/build-media.py`, then add `gallery` / `cover` entries to the project file.
- [ ] Two glTF models (< 4 MB, Draco/Meshopt, nodes named ARCH/STR/MEP and L01…) for the viewer:
      `model: { kind: "glb", src: "/models/x.glb" }`. Until then, Sky Height, Kolshet and Lodha Marq
      show a labelled parametric massing. The glTF path is written but untested against a real export.
- [ ] Synchro 4D clips (1080p MP4 + captions) and Enscape panoramas (equirectangular): put them in
      `public/media/` and list them in `MEDIA` in `src/data/site.ts`.
- [ ] S3 (data-centre cover), P1–P5 (process illustrations), E1 (404): not supplied. The site draws SVG
      stand-ins.
- [ ] Professional photo for About (a monogram tile is shown for now).
- [ ] Dynamo graph screenshots (drawn as SVG node diagrams for now).

## Image labelling

`t1` and `v1` are shown captioned "Illustrative image". `s1` and `s2` are used as covers for Hong Kah and
Shura Island, captioned "Illustrative image — not project imagery". Replace them as soon as real images are
approved (PDF §12 D).
