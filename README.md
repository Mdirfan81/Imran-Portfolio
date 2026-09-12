# BIM Portfolio — scroll-driven federated model

A single-page portfolio for **Mohammed Imran Khan, Senior BIM & VDC Engineer**. The page
behaves like a model review: you start on the federated massing, scroll, the facade
dissolves, the frame appears, services light up, and a section plane cuts the building.

---

## 1. Install

```bash
npm create vite@latest bim-portfolio -- --template react-ts
cd bim-portfolio
npm i three @react-three/fiber @react-three/drei gsap zustand maath
npm i -D tailwindcss @tailwindcss/vite @types/three
npm run dev
```

Then drop the `src/`, `index.html`, `vite.config.ts` and `tsconfig.json` from this folder
over the generated ones.

| Package | Why it's here |
|---|---|
| `three` | Renderer. Pinned via `manualChunks` so it lazy-splits out of the entry bundle. |
| `@react-three/fiber` | React reconciler for three.js. |
| `@react-three/drei` | `Instances`, `Grid`, `PerspectiveCamera`, `PerformanceMonitor`, `AdaptiveDpr`. |
| `gsap` + ScrollTrigger | Scroll orchestration. ScrollTrigger ships inside the `gsap` package. |
| `zustand` | Discrete UI state only (active section, theme, quality tier). |
| `maath` | Damping helpers if you want to swap the hand-rolled lerp in `CameraRig`. |
| `tailwindcss` v4 | Tokens live in `@theme` inside `src/styles/index.css`. |

---

## 2. Folder structure

```
src/
├─ main.tsx                    entry
├─ App.tsx                     canvas + overlay + orchestrator + theme
├─ config/
│  └─ sections.ts              ← camera keyframes, layer states, cut heights
├─ store/
│  └─ sceneState.ts            ← the GSAP↔R3F bridge + zustand UI store
├─ scroll/
│  └─ useScrollOrchestrator.ts ← one scrubbed master timeline
├─ three/
│  ├─ SceneCanvas.tsx          fixed background canvas, lights, grid, perf guards
│  ├─ CameraRig.tsx            damped camera driven by sceneState
│  ├─ BuildingModel.tsx        instanced shell / structure / MEP groups
│  └─ useLayer.ts              per-frame opacity + visibility + clipping plane
├─ components/
│  ├─ Overlay.tsx              all content sections
│  ├─ SheetSection.tsx         one full-viewport scroll station
│  └─ SheetNav.tsx             drawing index + theme toggle
├─ data/
│  └─ resume.ts                content, typed
└─ styles/
   └─ index.css                design tokens
```

Two files carry almost all the tuning: **`config/sections.ts`** (where the camera goes and
what's visible) and **`data/resume.ts`** (what it says). You can rebuild the entire
experience without touching the three.js code.

---

## 3. Architecture — layered separation

```
scroll event
     │
     ▼
GSAP ScrollTrigger ──writes floats──▶  sceneState  ◀──reads──  useFrame
  (master timeline)                  (plain object)            (CameraRig,
     │                                                          useLayer)
     │ onToggle, ~8× per session
     ▼
zustand  ──▶  React DOM overlay (nav highlight only)
```

The rule: **GSAP writes, `useFrame` reads, React is never in the loop.** `sceneState` is a
plain mutable module object — not React state, not a zustand store — so 60fps scroll
produces zero re-renders and zero layout thrash. The canvas tree renders once on mount.

### Camera
`CameraRig` applies a second, frame-rate-independent damping pass on top of GSAP's easing.
GSAP handles the choreography; the damping absorbs trackpad jitter so a fast flick never
snaps the camera.

### X-ray cutaway
Three named groups — `shell`, `structure`, `mep`. `useLayer` collects each group's
materials **once** on the first frame, caches them, and thereafter writes a single float
per material per frame. At opacity `< 0.01` the group's `visible` flips to `false`, so a
hidden layer costs nothing in the draw call list.

The section cut is a shared `THREE.Plane` with normal `(0, -1, 0)`; its `constant` is
`sceneState.cutHeight`, so geometry above the cut disappears. `gl.localClippingEnabled`
is set in `Canvas onCreated` — without it, clipping planes are silently ignored.

### Performance
- Everything repeated is an `InstancedMesh` → the whole tower is ~9 draw calls at any
  storey count.
- `PerformanceMonitor` drops DPR, antialiasing and storey count on sustained frame loss.
- No `transmission` material (it forces an extra render pass *and* overrides `opacity`,
  which is the value the timeline animates).
- No geometry or vector allocation inside `useFrame` — all temporaries are `useMemo`'d.

---

## 4. Swapping in the real model

Replace `BuildingModel.tsx` with a glTF load and keep the layer contract:

```bash
# Revit → IFC → glTF, then compress
npx gltf-transform optimize model.glb model-opt.glb --texture-compress webp
npx gltfjsx model-opt.glb --types --transform
```

```tsx
const { nodes } = useGLTF("/models/tower.glb");
// Name three top-level groups shell / structure / mep in Revit's export
// (or regroup here), then the existing hooks work unchanged:
useLayer(shellRef, "shell", { clipped: true });
```

Keep the file under ~8 MB for mobile. A 200 MW data centre model will not stream — export
a coordination-grade decimated version, not the LOD 500 delivery model.

---

## 5. Accessibility and quality floor

- All content lives in real DOM; the canvas is `aria-hidden` decoration.
- `prefers-reduced-motion` disables scrubbing — sections snap to their keyframe instead.
- Focus ring is safety-orange and never removed.
- Nav is keyboard-reachable anchors; the drawing index collapses below `lg`.
- Theme toggle switches to a light "plot sheet" mode via a root class.

### Known gaps to close before shipping
1. No mobile fallback poster — add a `matchMedia("(max-width: 640px)")` check that renders
   a static render instead of the canvas on low-end phones.
2. `Grid` from drei renders an infinite shader plane; on very old GPUs replace with a
   plain `gridHelper`.
3. Add `<meta property="og:image">` and a printable resume route (`App disableScene`).
