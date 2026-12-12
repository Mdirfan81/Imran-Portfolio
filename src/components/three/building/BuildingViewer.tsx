import {
  Component,
  Suspense,
  use,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { computeBounds, DEFAULT_FLOOR_HEIGHT, type SceneBounds } from "../../../lib/buildingGeometry";
import { loadBuilding } from "../../../lib/buildingModels";
import { useInView, useReducedMotion } from "../../../lib/hooks";
import type { BuildingConfig } from "../../../types/building";
import BuildingModel, { type HoverInfo, type ModelLayers } from "./BuildingModel";
import { BIM, createMaterials, type BuildingMaterials } from "./materials";

/**
 * Interactive 3D viewer for a BuildingConfig.
 *  - preview  (project card): rotate and auto-rotate only; the wheel scrolls the page.
 *  - embedded (case study):   toolbar, rotate and pan; zoom with the buttons or +/-.
 *  - full     (modal):        everything, including wheel and pinch zoom.
 */
export type ViewerMode = "preview" | "embedded" | "full";
type PresetName = "iso" | "front" | "top";

/** Camera presets: azimuth and polar angle in radians; distance is fitted to the viewport. */
const PRESETS: Record<PresetName, { theta: number; phi: number }> = {
  // Matches the project's BIM model view: front-right, 25° above the horizon.
  iso: { theta: 0.56, phi: 1.13 },
  front: { theta: 0, phi: 1.36 },
  top: { theta: 0, phi: 0.02 },
};
const MIN_PHI = 0.02;
const MAX_PHI = 1.45; // ~83°: the camera never drops below the ground
const FLY_IN = 1.6;
const RISE_DELAY = 0.2;
const RISE = 1.5;

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/* ───────────────────────── Camera director ───────────────────────── */

interface Pose {
  theta: number;
  phi: number;
  r: number;
  target: THREE.Vector3;
}

export interface DirectorApi {
  preset: (name: PresetName) => void;
  orbit: (dTheta: number, dPhi: number) => void;
  zoom: (factor: number) => void;
}

/** Distance along the ray from `o` (inside or before `box`) to where it leaves the box. */
function rayExit(o: THREE.Vector3, d: THREE.Vector3, box: THREE.Box3): number | null {
  let tmax = Infinity;
  for (const a of ["x", "y", "z"] as const) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < box.min[a] || o[a] > box.max[a]) return null;
      continue;
    }
    const t1 = (box.min[a] - o[a]) / d[a];
    const t2 = (box.max[a] - o[a]) / d[a];
    tmax = Math.min(tmax, Math.max(t1, t2));
  }
  return Number.isFinite(tmax) ? tmax : null;
}

const _dir = new THREE.Vector3();
const _box = new THREE.Box3();

/** Scene box corners relative to the orbit target, piles half in view. */
function sceneCorners(b: SceneBounds, target: THREE.Vector3): THREE.Vector3[] {
  const xs = [b.minX - b.cx, b.maxX - b.cx];
  const zs = [-(b.maxY - b.cy), -(b.minY - b.cy)];
  const ys = [-b.depth * 0.5, b.height];
  return xs.flatMap((x) => ys.flatMap((y) => zs.map((z) => new THREE.Vector3(x, y, z).sub(target))));
}

/**
 * Closest distance at which every corner fits the frustum, looking from
 * (theta, phi). For each corner: d ≥ p·u + |p·axis| / tan(half fov).
 */
function fitDistance(corners: THREE.Vector3[], theta: number, phi: number, fov: number, aspect: number) {
  const u = new THREE.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
  const right = new THREE.Vector3(0, 1, 0).cross(u).normalize();
  const up = u.clone().cross(right).normalize();
  const ty = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 0.94;
  const tx = ty * aspect;
  let d = 0;
  corners.forEach((p) => {
    const depth = p.dot(u);
    d = Math.max(d, depth + Math.abs(p.dot(right)) / tx, depth + Math.abs(p.dot(up)) / ty);
  });
  return d;
}

/** If the camera ended up inside a building, slide it back out along its view ray. */
function pushOut(cam: THREE.Vector3, target: THREE.Vector3, solids: THREE.Box3[]) {
  _dir.copy(cam).sub(target);
  const dist = _dir.length();
  if (dist < 1e-3) return;
  _dir.divideScalar(dist);
  let need = dist;
  solids.forEach((s) => {
    _box.copy(s).expandByScalar(3);
    if (!_box.containsPoint(cam)) return;
    const t = rayExit(target, _dir, _box);
    if (t !== null && t > need) need = t + 0.5;
  });
  if (need > dist) cam.copy(target).addScaledVector(_dir, need);
}

function Director({
  ref,
  bounds,
  mode,
  reduced,
  flyIn,
  autoRotate,
  onUserMove,
}: {
  ref: Ref<DirectorApi>;
  bounds: SceneBounds;
  mode: ViewerMode;
  reduced: boolean;
  flyIn: boolean;
  autoRotate: boolean;
  onUserMove: () => void;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const anim = useRef<{ from: Pose; to: Pose; start: number; duration: number; ease: (t: number) => number } | null>(null);
  const R = bounds.radius;
  const home = useMemo(() => new THREE.Vector3(0, (bounds.height - bounds.depth * 0.5) / 2, 0), [bounds]);
  const corners = useMemo(() => sceneCorners(bounds, home), [bounds, home]);
  const aspect = size.width / Math.max(1, size.height);
  const fit = useCallback(
    (name: PresetName) => fitDistance(corners, PRESETS[name].theta, PRESETS[name].phi, camera.fov, aspect),
    [aspect, camera.fov, corners],
  );
  // Far enough out to see the whole site on a narrow phone screen too.
  const maxDistance = Math.max(R * 3.5, fit("iso") * 1.4);

  const presetPose = useCallback(
    (name: PresetName): Pose => ({ ...PRESETS[name], r: fit(name), target: home.clone() }),
    [fit, home],
  );

  const current = useCallback((): Pose => {
    const target = controls.current ? controls.current.target.clone() : home.clone();
    const off = camera.position.clone().sub(target);
    const r = off.length() || 1;
    return { theta: Math.atan2(off.x, off.z), phi: Math.acos(clamp(off.y / r, -1, 1)), r, target };
  }, [camera, home]);

  const apply = useCallback(
    (p: Pose) => {
      const s = Math.sin(p.phi);
      camera.position.set(
        p.target.x + p.r * s * Math.sin(p.theta),
        p.target.y + p.r * Math.cos(p.phi),
        p.target.z + p.r * s * Math.cos(p.theta),
      );
      controls.current?.target.copy(p.target);
      camera.lookAt(p.target);
      invalidate();
    },
    [camera, invalidate],
  );

  const animateTo = useCallback(
    (to: Pose, duration: number, ease = easeInOut) => {
      if (reduced || duration <= 0) {
        anim.current = null;
        apply(to);
        return;
      }
      const from = current();
      // Shortest way round.
      const d = ((((to.theta - from.theta + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      anim.current = { from, to: { ...to, theta: from.theta + d }, start: performance.now(), duration, ease };
      invalidate();
    },
    [apply, current, invalidate, reduced],
  );

  useImperativeHandle(
    ref,
    () => ({
      preset: (name) => animateTo(presetPose(name), 0.9),
      orbit: (dTheta, dPhi) => {
        const c = current();
        animateTo({ ...c, theta: c.theta + dTheta, phi: clamp(c.phi + dPhi, MIN_PHI, MAX_PHI) }, 0.25);
      },
      zoom: (factor) => {
        const c = current();
        animateTo({ ...c, r: clamp(c.r * factor, R * 0.35, maxDistance) }, 0.3);
      },
    }),
    [R, animateTo, current, maxDistance, presetPose],
  );

  // Opening shot: fly in from high and wide, or cut straight to the iso view.
  useLayoutEffect(() => {
    camera.near = 2;
    camera.far = R * 20;
    camera.updateProjectionMatrix();
    const iso = presetPose("iso");
    if (flyIn && !reduced) {
      apply({ theta: iso.theta - 0.9, phi: 0.8, r: iso.r * 1.7, target: iso.target.clone() });
      animateTo(iso, FLY_IN, easeOut);
    } else {
      apply(iso);
    }
    // Only on mount: later changes go through the API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Let the page scroll on touch in the card and the case study: one-finger
  // vertical swipes scroll, horizontal ones rotate.
  useEffect(() => {
    const el = controls.current?.domElement as HTMLElement | undefined;
    if (el) el.style.touchAction = mode === "full" ? "none" : "pan-y";
  }, [mode]);

  useEffect(() => invalidate(), [autoRotate, invalidate]);

  useFrame(() => {
    const a = anim.current;
    if (!a) return;
    const t = Math.min(1, (performance.now() - a.start) / (a.duration * 1000));
    const e = a.ease(t);
    apply({
      theta: lerp(a.from.theta, a.to.theta, e),
      phi: lerp(a.from.phi, a.to.phi, e),
      r: lerp(a.from.r, a.to.r, e),
      target: a.from.target.clone().lerp(a.to.target, e),
    });
    if (t >= 1) anim.current = null;
  });

  const onChange = useCallback(() => {
    const c = controls.current;
    if (!c) return;
    const t = c.target;
    t.set(
      clamp(t.x, bounds.minX - bounds.cx, bounds.maxX - bounds.cx),
      clamp(t.y, 2, bounds.height * 0.9),
      clamp(t.z, -(bounds.maxY - bounds.cy), -(bounds.minY - bounds.cy)),
    );
    pushOut(camera.position, t, bounds.solids);
  }, [bounds, camera]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.7}
      enableZoom={mode === "full"}
      zoomSpeed={0.9}
      enablePan={mode !== "preview"}
      screenSpacePanning
      minDistance={R * 0.35}
      maxDistance={maxDistance}
      minPolarAngle={MIN_PHI}
      maxPolarAngle={MAX_PHI}
      autoRotate={autoRotate}
      autoRotateSpeed={0.5}
      onChange={onChange}
      onStart={() => {
        anim.current = null;
        onUserMove();
      }}
    />
  );
}

/* ───────────────────────── Intro: floors rise ───────────────────────── */

/** Raises the shared clipping plane level by level from the ground up. */
function Rise({
  clip,
  mats,
  active,
  height,
  fh,
  onDone,
}: {
  clip: THREE.Plane;
  mats: BuildingMaterials;
  active: boolean;
  height: number;
  fh: number;
  onDone: () => void;
}) {
  const start = useRef<number | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    start.current = null;
    clip.constant = active ? 0 : 1e5;
    mats.cap.visible = active;
    invalidate();
  }, [active, clip, mats, invalidate]);

  useFrame((state) => {
    if (!active) return;
    const now = state.clock.elapsedTime;
    if (start.current === null) start.current = now;
    const t = (now - start.current - RISE_DELAY) / RISE;
    if (t <= 0) return;
    if (t >= 1) {
      onDone();
      return;
    }
    // Each storey eases in on its own, so the build reads floor by floor.
    const levels = Math.max(1, Math.ceil(height / fh));
    const L = easeInOut(t) * levels;
    const i = Math.floor(L);
    const f = L - i;
    clip.constant = (i + f * f * (3 - 2 * f)) * (height / levels) + 0.02;
  });
  return null;
}

/* ───────────────────────── Ground ───────────────────────── */

function Ground({ radius, foundations }: { radius: number; foundations: boolean }) {
  return (
    <>
      {/* Turns see-through with the Foundations layer so the piles show. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.04, 0]} renderOrder={-1} raycast={() => null}>
        <planeGeometry args={[radius * 14, radius * 14]} />
        <meshBasicMaterial color="#0d1626" transparent opacity={foundations ? 0.5 : 1} depthWrite={!foundations} />
      </mesh>
      <Grid
        args={[radius * 8, radius * 8]}
        cellSize={4}
        cellThickness={0.6}
        cellColor="#1c2b45"
        sectionSize={20}
        sectionThickness={1}
        sectionColor="#2a3b57"
        fadeDistance={radius * 5}
        fadeStrength={1.2}
        infiniteGrid
      />
    </>
  );
}

/* ───────────────────────── Scene ───────────────────────── */

function Scene({
  config,
  bounds,
  layers,
  mode,
  reduced,
  intro,
  autoRotate,
  directorRef,
  onIntroDone,
  onHover,
  onUserMove,
}: {
  config: BuildingConfig;
  bounds: SceneBounds;
  layers: ModelLayers;
  mode: ViewerMode;
  reduced: boolean;
  intro: boolean;
  autoRotate: boolean;
  directorRef: Ref<DirectorApi>;
  onIntroDone: () => void;
  onHover: (h: HoverInfo | null) => void;
  onUserMove: () => void;
}) {
  const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5), []);
  const mats = useMemo(() => createMaterials(clip), [clip]);
  useEffect(() => () => mats.dispose(), [mats]);
  const R = bounds.radius;

  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#e3efff", "#3a4350", 0.8]} />
      <directionalLight position={[R * 0.7, R * 1.4, R]} intensity={1.5} />
      <directionalLight position={[-R, R * 0.5, -R * 0.6]} intensity={0.35} color="#bfe6ff" />

      {/* Centre the site on the origin: plan y runs to -z. */}
      <group position={[-bounds.cx, 0, bounds.cy]}>
        <BuildingModel config={config} layers={layers} mats={mats} clip={clip} showLabels={!intro && mode !== "preview"} onHover={onHover} />
      </group>

      <Ground radius={R} foundations={layers.foundations} />
      <Rise
        clip={clip}
        mats={mats}
        active={intro}
        height={bounds.height}
        fh={config.floorHeight ?? DEFAULT_FLOOR_HEIGHT}
        onDone={onIntroDone}
      />
      <Director
        ref={directorRef}
        bounds={bounds}
        mode={mode}
        reduced={reduced}
        flyIn={intro}
        autoRotate={autoRotate}
        onUserMove={onUserMove}
      />
    </>
  );
}

/* ───────────────────────── DOM overlay ───────────────────────── */

function Tooltip({ register, wrap }: { register: RefObject<(h: HoverInfo | null) => void>; wrap: RefObject<HTMLDivElement | null> }) {
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  useEffect(() => {
    register.current = (h) => {
      setHover(h);
      if (h && wrap.current) setBox(wrap.current.getBoundingClientRect());
    };
    return () => {
      register.current = () => {};
    };
  }, [register, wrap]);
  if (!hover || !box) return null;
  const x = hover.clientX - box.left;
  const y = hover.clientY - box.top;
  return (
    <div
      className="pointer-events-none absolute z-20 rounded-md border border-blueprint/60 bg-ink/90 px-2 py-1 font-mono text-[11px] whitespace-nowrap text-cloud shadow-lg"
      style={{ left: Math.max(8, Math.min(x + 14, box.width - 190)), top: Math.max(8, y - 34) }}
      role="status"
    >
      {hover.name} <span className="text-amber">· {hover.levels}</span>
    </div>
  );
}

function ToolButton({
  pressed,
  onClick,
  children,
  label,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onClick={onClick}
      className="btn btn-ghost !min-h-[34px] shrink-0 bg-ink/70 !px-2.5 !py-1 !text-[0.6875rem]"
    >
      {children}
    </button>
  );
}

const Swatch = ({ color, on }: { color: string; on: boolean }) => (
  <span
    aria-hidden="true"
    className="h-2.5 w-2.5 rounded-sm"
    style={{ background: on ? color : "transparent", border: `1px solid ${color}` }}
  />
);

const RotateIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M13.5 8A5.5 5.5 0 1 1 11.9 4.1M13.5 2v3h-3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ExpandIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ───────────────────────── Viewer ───────────────────────── */

const DEFAULT_LAYERS: ModelLayers = { context: true, podium: true, foundations: true };

function Viewer({
  config,
  mode,
  title,
  onExpand,
}: {
  config: BuildingConfig;
  mode: ViewerMode;
  title: string;
  onExpand?: () => void;
}) {
  const reduced = useReducedMotion();
  const bounds = useMemo(() => computeBounds(config), [config]);
  const [layers, setLayers] = useState<ModelLayers>(DEFAULT_LAYERS);
  const [autoRotate, setAutoRotate] = useState(mode === "preview" && !reduced);
  const [intro, setIntro] = useState(!reduced);
  const [view, setView] = useState<PresetName | null>("iso");
  const director = useRef<DirectorApi>(null);
  const tooltip = useRef<(h: HoverInfo | null) => void>(() => {});
  const [wrap, inView] = useInView<HTMLDivElement>("100px");

  useEffect(() => {
    if (reduced) {
      setAutoRotate(false);
      setIntro(false);
    }
  }, [reduced]);

  const onHover = useCallback((h: HoverInfo | null) => tooltip.current(h), []);
  const onIntroDone = useCallback(() => setIntro(false), []);
  const onUserMove = useCallback(() => setView(null), []);

  const canZoom = mode !== "preview";
  const preset = (name: PresetName) => {
    director.current?.preset(name);
    setView(name);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = director.current;
    if (!d || e.target !== e.currentTarget) return;
    const step = 0.2;
    if (e.key === "ArrowLeft") d.orbit(-step, 0);
    else if (e.key === "ArrowRight") d.orbit(step, 0);
    else if (e.key === "ArrowUp") d.orbit(0, -step * 0.6);
    else if (e.key === "ArrowDown") d.orbit(0, step * 0.6);
    else if (canZoom && (e.key === "+" || e.key === "=")) d.zoom(1 / 1.25);
    else if (canZoom && (e.key === "-" || e.key === "_")) d.zoom(1.25);
    else return;
    e.preventDefault();
    setView(null);
  };

  // Render continuously only while something moves and the viewer is on screen.
  const animating = (autoRotate || intro) && inView;
  const toggle = (k: keyof ModelLayers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const hint =
    mode === "full"
      ? "Drag to rotate · right-drag or two fingers to pan · scroll or pinch to zoom · arrow keys · Esc to close"
      : mode === "embedded"
        ? "Drag to rotate · right-drag to pan · expand for scroll zoom"
        : "Drag to rotate";

  return (
    <div
      ref={wrap}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="region"
      aria-roledescription="3D model viewer"
      aria-label={`3D model of ${title}. Arrow keys rotate${canZoom ? ", plus and minus zoom" : ""}.`}
      className="relative h-full w-full overflow-hidden bg-ink outline-none focus-visible:ring-2 focus-visible:ring-blueprint focus-visible:ring-inset"
    >
      <Canvas
        flat
        frameloop={animating ? "always" : "demand"}
        dpr={mode === "preview" ? [1, 1.5] : [1, 2]}
        camera={{ fov: 30, near: 2, far: 5000, position: [0, bounds.radius, bounds.radius * 3] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          gl.setClearColor("#0b1220");
        }}
        onPointerMissed={() => tooltip.current(null)}
      >
        <Scene
          config={config}
          bounds={bounds}
          layers={layers}
          mode={mode}
          reduced={reduced}
          intro={intro}
          autoRotate={autoRotate}
          directorRef={director}
          onIntroDone={onIntroDone}
          onHover={onHover}
          onUserMove={onUserMove}
        />
      </Canvas>

      <Tooltip register={tooltip} wrap={wrap} />

      {mode !== "preview" ? (
        <p className="label pointer-events-none absolute top-3 left-3 max-w-[60%] rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">
          Massing rebuilt from the BIM model view
        </p>
      ) : null}

      {mode === "embedded" && onExpand ? (
        <button
          type="button"
          onClick={onExpand}
          className="btn btn-secondary absolute top-3 right-3 z-10 !min-h-[36px] bg-ink/80 !px-3 !py-1"
        >
          <ExpandIcon /> Expand
        </button>
      ) : null}

      {mode === "preview" ? (
        <div className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-2">
          <ToolButton
            pressed={autoRotate}
            onClick={() => setAutoRotate((a) => !a)}
            label={autoRotate ? "Stop auto-rotate" : "Auto-rotate"}
          >
            <RotateIcon />
          </ToolButton>
          <span className="label pointer-events-none rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">{hint}</span>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-0 z-10 border-t border-gridline bg-surface/90 backdrop-blur-sm">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto p-2" role="toolbar" aria-label="Model view controls">
            {(["iso", "front", "top"] as const).map((v) => (
              <ToolButton key={v} pressed={view === v} onClick={() => preset(v)}>
                {v === "iso" ? "Iso" : v === "front" ? "Front" : "Top"}
              </ToolButton>
            ))}
            <ToolButton onClick={() => preset("iso")} label="Reset view">
              Reset
            </ToolButton>
            <span className="mx-1 h-5 w-px shrink-0 bg-gridline" aria-hidden="true" />
            <ToolButton pressed={autoRotate} onClick={() => setAutoRotate((a) => !a)}>
              <RotateIcon /> Rotate
            </ToolButton>
            <span className="mx-1 h-5 w-px shrink-0 bg-gridline" aria-hidden="true" />
            <ToolButton pressed={layers.context} onClick={() => toggle("context")}>
              <Swatch color={BIM.context} on={layers.context} /> Context
            </ToolButton>
            <ToolButton pressed={layers.podium} onClick={() => toggle("podium")}>
              <Swatch color={BIM.podium} on={layers.podium} /> Podium
            </ToolButton>
            <ToolButton pressed={layers.foundations} onClick={() => toggle("foundations")}>
              <Swatch color={BIM.pile} on={layers.foundations} /> Piles
            </ToolButton>
            <span className="mx-1 h-5 w-px shrink-0 bg-gridline" aria-hidden="true" />
            <ToolButton onClick={() => director.current?.zoom(1.25)} label="Zoom out">
              −
            </ToolButton>
            <ToolButton onClick={() => director.current?.zoom(1 / 1.25)} label="Zoom in">
              +
            </ToolButton>
            <span className="label ml-2 hidden shrink-0 text-xs md:text-[0.6875rem] text-steel lg:inline">{hint}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Loading ───────────────────────── */

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface BuildingViewerProps {
  /** File name in src/data/models, without .ts. */
  id: string;
  mode: ViewerMode;
  title: string;
  /** Shown while the model loads: usually the project's static image. */
  fallback?: ReactNode;
  onExpand?: () => void;
}

function Loaded(props: BuildingViewerProps) {
  const config = use(loadBuilding(props.id));
  return <Viewer config={config} mode={props.mode} title={props.title} onExpand={props.onExpand} />;
}

function BuildingViewer(props: BuildingViewerProps) {
  const fallback = props.fallback ?? <div className="grid h-full w-full place-items-center bg-ink text-sm text-steel">Loading model…</div>;
  return (
    <Boundary
      fallback={
        <div className="grid h-full w-full place-items-center bg-ink p-4 text-center text-sm text-steel">
          The 3D model couldn't load in this browser.
        </div>
      }
    >
      <Suspense fallback={fallback}>
        <Loaded {...props} />
      </Suspense>
    </Boundary>
  );
}

export default BuildingViewer;
