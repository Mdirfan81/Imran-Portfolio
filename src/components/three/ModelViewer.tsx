import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Discipline, ParametricTower, ProjectModel } from "../../content";

type Visibility = Record<Discipline, boolean>;

const PODIUM_FH = 4.2;
const TOWER_FH = 3.2;
const EXPLODE_GAP = 2.6;

/** Shared horizontal section plane: keeps everything below `constant`. */
const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);

/** Critically damped spring, ~0.8 s settle (§8 "spring easing"). */
function spring(state: { x: number; v: number }, target: number, dt: number, omega = 9) {
  const a = omega * omega * (target - state.x) - 2 * omega * state.v;
  state.v += a * dt;
  state.x += state.v * dt;
  return state.x;
}

/* ───────────────────────── Parametric massing ───────────────────────── */

interface Part {
  p: [number, number, number];
  s: [number, number, number];
  level: number;
}

type PartKey = "slab" | "column" | "core" | "facadeX" | "facadeZ" | "duct" | "riser";

const PART_DISCIPLINE: Record<PartKey, Discipline> = {
  slab: "Structure",
  column: "Structure",
  core: "Structure",
  facadeX: "Architecture",
  facadeZ: "Architecture",
  duct: "MEP",
  riser: "MEP",
};

function buildParts(towers: ParametricTower[]) {
  const parts: Record<PartKey, Part[]> = {
    slab: [],
    column: [],
    core: [],
    facadeX: [],
    facadeZ: [],
    duct: [],
    riser: [],
  };
  let maxHeight = 0;
  let maxLevel = 0;
  let span = 0;

  towers.forEach((t) => {
    const [ox, oz] = t.offset ?? [0, 0];
    const [tw, td] = t.footprint;
    span = Math.max(span, Math.abs(ox) + tw, Math.abs(oz) + td);
    let y = 0;
    const total = t.podium + t.levels;
    for (let l = 0; l < total; l += 1) {
      const podium = l < t.podium;
      const fh = podium ? PODIUM_FH : TOWER_FH;
      const w = podium ? tw + 10 : tw;
      const d = podium ? td + 8 : td;
      const mid = y + fh / 2;
      parts.slab.push({ p: [ox, y + fh - 0.15, oz], s: [w, 0.3, d], level: l });
      const nx = podium ? 6 : 4;
      const nz = podium ? 4 : 3;
      for (let i = 0; i < nx; i += 1) {
        for (let k = 0; k < nz; k += 1) {
          const x = ox - w / 2 + 0.6 + ((w - 1.2) * i) / (nx - 1);
          const z = oz - d / 2 + 0.6 + ((d - 1.2) * k) / (nz - 1);
          parts.column.push({ p: [x, mid, z], s: [0.6, fh, 0.6], level: l });
        }
      }
      parts.core.push({ p: [ox, mid, oz], s: [tw * 0.22, fh, td * 0.34], level: l });
      parts.facadeX.push({ p: [ox, mid, oz - d / 2], s: [w, fh * 0.9, 0.08], level: l });
      parts.facadeX.push({ p: [ox, mid, oz + d / 2], s: [w, fh * 0.9, 0.08], level: l });
      parts.facadeZ.push({ p: [ox - w / 2, mid, oz], s: [0.08, fh * 0.9, d], level: l });
      parts.facadeZ.push({ p: [ox + w / 2, mid, oz], s: [0.08, fh * 0.9, d], level: l });
      parts.duct.push({ p: [ox, y + fh - 0.75, oz + d * 0.22], s: [w * 0.78, 0.4, 0.55], level: l });
      parts.riser.push({ p: [ox + tw * 0.16, mid, oz], s: [0.55, fh, 0.55], level: l });
      y += fh;
      maxLevel = Math.max(maxLevel, l);
    }
    maxHeight = Math.max(maxHeight, y);
  });
  return { parts, maxHeight, maxLevel, span };
}

const MATERIALS: Record<PartKey, () => THREE.Material> = {
  slab: () => new THREE.MeshStandardMaterial({ color: "#F59E0B", roughness: 0.7 }),
  column: () => new THREE.MeshStandardMaterial({ color: "#F59E0B", roughness: 0.6 }),
  core: () => new THREE.MeshStandardMaterial({ color: "#B4690E", roughness: 0.8 }),
  facadeX: () =>
    new THREE.MeshStandardMaterial({
      color: "#38BDF8",
      emissive: "#0b4a6b",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  facadeZ: () =>
    new THREE.MeshStandardMaterial({
      color: "#38BDF8",
      emissive: "#0b4a6b",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  duct: () => new THREE.MeshStandardMaterial({ color: "#34D399", emissive: "#065f46", roughness: 0.5 }),
  riser: () => new THREE.MeshStandardMaterial({ color: "#34D399", emissive: "#065f46", roughness: 0.5 }),
};

interface SceneProps {
  explode: boolean;
  cut: number;
  visible: Visibility;
  onBounds: (b: { height: number; span: number }) => void;
}

function ParametricModel({ towers, explode, cut, visible, onBounds }: SceneProps & { towers: ParametricTower[] }) {
  const { parts, maxHeight, maxLevel, span } = useMemo(() => buildParts(towers), [towers]);
  const meshes = useRef<Partial<Record<PartKey, THREE.InstancedMesh>>>({});
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const materials = useMemo(() => {
    const m = {} as Record<PartKey, THREE.Material>;
    (Object.keys(MATERIALS) as PartKey[]).forEach((k) => {
      m[k] = MATERIALS[k]();
      m[k].clippingPlanes = [cutPlane];
    });
    return m;
  }, []);
  const ex = useRef({ x: 0, v: 0 });
  const cs = useRef({ x: 1, v: 0 });
  const lastE = useRef(-1);
  const tmp = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => onBounds({ height: maxHeight, span }), [maxHeight, span, onBounds]);
  useEffect(
    () => () => {
      box.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    },
    [box, materials],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const e = spring(ex.current, explode ? 1 : 0, dt);
    const c = spring(cs.current, cut, dt);
    const height = maxHeight + maxLevel * EXPLODE_GAP * Math.max(0, e);
    cutPlane.constant = c >= 0.999 ? 1e4 : c * height + 0.05;

    if (Math.abs(e - lastE.current) < 1e-4) return;
    lastE.current = e;
    (Object.keys(parts) as PartKey[]).forEach((key) => {
      const mesh = meshes.current[key];
      if (!mesh) return;
      parts[key].forEach((part, i) => {
        tmp.position.set(part.p[0], part.p[1] + part.level * EXPLODE_GAP * e, part.p[2]);
        tmp.scale.set(part.s[0], part.s[1], part.s[2]);
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  });

  return (
    <group>
      {(Object.keys(parts) as PartKey[]).map((key) => (
        <instancedMesh
          key={key}
          ref={(m) => {
            if (m) meshes.current[key] = m;
          }}
          args={[box, materials[key], parts[key].length]}
          visible={visible[PART_DISCIPLINE[key]]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

/* ───────────────────────── Real glTF export ───────────────────────── */

const LEVEL_RE = /(?:^|[^a-z])L(?:evel)?[\s_-]?(\d{1,3})(?!\d)/i;

function disciplineOf(names: string): Discipline {
  if (/mep|mech|elec|plumb|duct|pipe/i.test(names)) return "MEP";
  if (/str|struct|column|beam|slab|found/i.test(names)) return "Structure";
  return "Architecture";
}

/**
 * Loads a Revit → glTF export. Discipline comes from node names containing
 * ARCH / STR / MEP; levels from names like "L01" or "Level 02". Untested
 * against a real export yet — check node names when the first model lands.
 */
function GlbModel({ src, explode, cut, visible, onBounds }: SceneProps & { src: string }) {
  const { scene } = useGLTF(src, true, true);
  const ex = useRef({ x: 0, v: 0 });
  const cs = useRef({ x: 1, v: 0 });

  const info = useMemo(() => {
    const root = scene.clone(true);
    const bbox = new THREE.Box3().setFromObject(root);
    const size = bbox.getSize(new THREE.Vector3());
    const centre = bbox.getCenter(new THREE.Vector3());
    root.position.set(-centre.x, -bbox.min.y, -centre.z);

    const meshes: { mesh: THREE.Mesh; discipline: Discipline }[] = [];
    const levels = new Map<THREE.Object3D, { level: number; baseY: number }>();
    root.traverse((o) => {
      const m = LEVEL_RE.exec(o.name);
      if (m && !levels.has(o)) {
        // Only the outermost node carrying a level name moves.
        let p = o.parent;
        let nested = false;
        while (p) {
          if (levels.has(p)) nested = true;
          p = p.parent;
        }
        if (!nested) levels.set(o, { level: Number(m[1]), baseY: o.position.y });
      }
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      let names = "";
      let p: THREE.Object3D | null = mesh;
      while (p) {
        names += ` ${p.name}`;
        p = p.parent;
      }
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const cloned = list.map((mat) => {
        const c = mat.clone();
        c.clippingPlanes = [cutPlane];
        return c;
      });
      mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
      meshes.push({ mesh, discipline: disciplineOf(names) });
    });
    const maxLevel = Math.max(0, ...Array.from(levels.values()).map((l) => l.level));
    const gap = levels.size ? size.y / Math.max(1, levels.size) : 0;
    return { root, meshes, levels, height: size.y, span: Math.max(size.x, size.z), maxLevel, gap };
  }, [scene]);

  useEffect(() => onBounds({ height: info.height, span: info.span }), [info, onBounds]);
  useEffect(() => {
    info.meshes.forEach(({ mesh, discipline }) => {
      mesh.visible = visible[discipline];
    });
  }, [info, visible]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const e = spring(ex.current, explode ? 1 : 0, dt);
    const c = spring(cs.current, cut, dt);
    info.levels.forEach(({ level, baseY }, node) => {
      node.position.y = baseY + level * info.gap * 0.8 * e;
    });
    const height = info.height + info.maxLevel * info.gap * 0.8 * Math.max(0, e);
    cutPlane.constant = c >= 0.999 ? 1e4 : c * height + 0.05;
  });

  return <primitive object={info.root} />;
}

/* ───────────────────────── Camera + viewer chrome ───────────────────────── */

function Rig({ bounds, resetKey }: { bounds: { height: number; span: number }; resetKey: number }) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  useLayoutEffect(() => {
    const r = Math.max(bounds.height, bounds.span) || 40;
    camera.position.set(r * 1.2, r * 0.75, r * 1.4);
    camera.near = 0.1;
    camera.far = r * 20;
    camera.updateProjectionMatrix();
    controls.current?.target.set(0, bounds.height * 0.42, 0);
    controls.current?.update();
  }, [bounds, camera, resetKey]);
  const r = Math.max(bounds.height, bounds.span) || 40;
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={r * 0.25}
      maxDistance={r * 3}
      maxPolarAngle={Math.PI * 0.495}
    />
  );
}

const DISCIPLINES: { key: Discipline; label: string; color: string }[] = [
  { key: "Architecture", label: "Arch", color: "#38BDF8" },
  { key: "Structure", label: "Structure", color: "#F59E0B" },
  { key: "MEP", label: "MEP", color: "#34D399" },
];

/**
 * Interactive model viewer (F-05, F-12): orbit, zoom, discipline toggles,
 * exploded floors and a section-cut slider. Lazy-loaded, unmounted on close.
 */
/** Parametric massing or a glTF export; "building" configs use BuildingViewer. */
type MassingModel = Exclude<ProjectModel, { kind: "building" }>;

function ModelViewer({ model, title, onClose }: { model: MassingModel; title: string; onClose: () => void }) {
  const [visible, setVisible] = useState<Visibility>({ Architecture: true, Structure: true, MEP: true });
  const [explode, setExplode] = useState(false);
  const [cut, setCut] = useState(1);
  const [bounds, setBounds] = useState({ height: 60, span: 40 });
  const [resetKey, setResetKey] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const scene = { explode, cut, visible, onBounds: setBounds };

  return (
    <div
      data-lenis-prevent
      role="region"
      aria-label={`3D model viewer — ${title}`}
      className="fixed inset-0 z-[90] flex flex-col bg-ink md:relative md:inset-auto md:z-auto md:aspect-[16/10] md:overflow-hidden md:rounded-[12px] md:border md:border-gridline"
    >
      <div className="relative min-h-0 flex-1 touch-none">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ fov: 35 }}
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl }) => {
            gl.localClippingEnabled = true;
            gl.setClearColor("#0B1220");
          }}
        >
          <ambientLight intensity={0.55} />
          <hemisphereLight args={["#bfe6ff", "#0b1220", 0.6]} />
          <directionalLight position={[60, 120, 80]} intensity={1.7} />
          <directionalLight position={[-80, 40, -60]} intensity={0.6} color="#38BDF8" />
          <Suspense fallback={null}>
            {model.kind === "parametric" ? (
              <ParametricModel towers={model.towers} {...scene} />
            ) : (
              <GlbModel src={model.src} {...scene} />
            )}
          </Suspense>
          <gridHelper args={[400, 80, "#2A3B57", "#16223a"]} position={[0, -0.02, 0]} />
          <Rig bounds={bounds} resetKey={resetKey} />
        </Canvas>
        {model.kind === "parametric" ? (
          <p className="label pointer-events-none absolute top-3 left-3 max-w-[70%] rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">
            Representative parametric massing — not the delivered model
          </p>
        ) : null}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="btn btn-ghost absolute top-3 right-3 !min-h-[36px] bg-ink/80 !px-3 !py-1"
        >
          Close
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-gridline bg-surface/95 p-3">
        <div className="flex gap-1" role="group" aria-label="Disciplines">
          {DISCIPLINES.map((d) => (
            <button
              key={d.key}
              type="button"
              aria-pressed={visible[d.key]}
              onClick={() => setVisible((v) => ({ ...v, [d.key]: !v[d.key] }))}
              className="btn btn-ghost !min-h-[36px] !px-3 !py-1"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: visible[d.key] ? d.color : "transparent", border: `1px solid ${d.color}` }}
                aria-hidden="true"
              />
              {d.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={explode}
          onClick={() => setExplode((e) => !e)}
          className="btn btn-ghost !min-h-[36px] !px-3 !py-1"
        >
          Exploded floors
        </button>
        <label className="label flex min-w-[180px] flex-1 items-center gap-3 text-steel">
          Section cut
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={cut}
            onChange={(e) => setCut(Number(e.target.value))}
            className="flex-1 accent-[#38BDF8]"
            aria-valuetext={cut >= 0.999 ? "No cut" : `${Math.round(cut * 100)}% of height`}
          />
        </label>
        <button type="button" onClick={() => setResetKey((k) => k + 1)} className="btn btn-ghost !min-h-[36px] !px-3 !py-1">
          Reset view
        </button>
      </div>
    </div>
  );
}

export default ModelViewer;
