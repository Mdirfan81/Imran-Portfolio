import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BayType, BuildingConfig, Polygon, TowerSpec, Vec2 } from "../types/building";

/*
 * Turns a BuildingConfig into three.js geometry. Plan [x, y] maps to world
 * (x, height, -y), so "back" in plan is -z in the scene. Repeated parts
 * (windows, balconies, piles, trees, frame members) come back as instance
 * matrices for one InstancedMesh each; static parts that share a material
 * are merged.
 */

export const DEFAULT_FLOOR_HEIGHT = 3.2;
const PARAPET = 0.9;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/* ───────────────────────── Polygon helpers ───────────────────────── */

export function signedArea(poly: Polygon): number {
  let a = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

interface Edge {
  a: Vec2;
  len: number;
  /** Unit direction a → b. */
  dir: Vec2;
  /** Unit outward normal. */
  normal: Vec2;
}

export function edgesOf(poly: Polygon): Edge[] {
  const ccw = signedArea(poly) > 0;
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const dir: Vec2 = [dx / len, dy / len];
    const normal: Vec2 = ccw ? [dir[1], -dir[0]] : [-dir[1], dir[0]];
    return { a, len, dir, normal };
  });
}

/** Mitred offset: positive grows the polygon, negative shrinks it. */
export function offsetPolygon(poly: Polygon, d: number): Polygon {
  const edges = edgesOf(poly);
  return poly.map((p, i) => {
    const n1 = edges[(i - 1 + edges.length) % edges.length].normal;
    const n2 = edges[i].normal;
    let mx = n1[0] + n2[0];
    let my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml;
    my /= ml;
    const k = d / Math.max(0.25, mx * n1[0] + my * n1[1]);
    return [p[0] + mx * k, p[1] + my * k];
  });
}

export function bboxOf(poly: Polygon) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/* ───────────────────────── Primitive builders ───────────────────────── */

/** Vertical prism from `bottom` to `top`. */
export function extrude(poly: Polygon, bottom: number, top: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, top - bottom), bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); // (x, y, z) → (x, z, -y)
  g.translate(0, bottom, 0);
  return g;
}

/** Flat horizontal polygon at height h, facing up. */
export function flat(poly: Polygon, h: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, h, 0);
  return g;
}

/** Closed outline at each elevation, pushed `out` metres off the face. */
function ringLines(poly: Polygon, elevations: number[], out = 0.03): THREE.BufferGeometry {
  const ring = offsetPolygon(poly, out);
  const pos: number[] = [];
  elevations.forEach((h) => {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      pos.push(a[0], h, -a[1], b[0], h, -b[1]);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

/** Box matrix sitting on an edge: local X along the edge, local Z out of the face. */
function onEdge(e: Edge, along: number, out: number, y: number, w: number, h: number, d: number): THREE.Matrix4 {
  const px = e.a[0] + e.dir[0] * along + e.normal[0] * out;
  const py = e.a[1] + e.dir[1] * along + e.normal[1] * out;
  _p.set(px, y, -py);
  _q.setFromAxisAngle(Y_AXIS, Math.atan2(e.dir[1], e.dir[0]));
  _s.set(w, h, d);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

function boxAt(x: number, y: number, z: number, w: number, h: number, d: number, angle = 0): THREE.Matrix4 {
  _p.set(x, y, z);
  _q.setFromAxisAngle(Y_AXIS, angle);
  _s.set(w, h, d);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

/* ───────────────────────── Levels and bounds ───────────────────────── */

export interface TowerLevels {
  fh: number;
  /** Tower base elevation (top of podium for a tower on level 3). */
  base: number;
  /** Top of the lobby storey, or `base` without a lobby. */
  bodyBase: number;
  typical: number;
  /** Roof slab level. */
  top: number;
  /** Highest point: parapet, crown or roof plant. */
  peak: number;
  /** "G+n" storey count. */
  gPlus: number;
}

export function towerLevels(config: BuildingConfig, tower: TowerSpec): TowerLevels {
  const fh = tower.floorHeight ?? config.floorHeight ?? DEFAULT_FLOOR_HEIGHT;
  const podLevels = config.podium?.levels ?? 0;
  const podFh = config.podium?.floorHeight ?? config.floorHeight ?? DEFAULT_FLOOR_HEIGHT;
  const base =
    tower.baseLevel <= podLevels ? tower.baseLevel * podFh : podLevels * podFh + (tower.baseLevel - podLevels) * fh;
  const lobbyH = tower.lobby ? (tower.lobbyHeight ?? fh) : 0;
  const typical = Math.max(0, tower.levels - (tower.lobby ? 1 : 0));
  const bodyBase = base + lobbyH;
  const top = bodyBase + typical * fh;
  const above = Math.max(
    PARAPET,
    tower.crown && tower.crown.type !== "none" ? tower.crown.height : 0,
    ...(tower.roof ?? []).map((r) => r.height),
  );
  return { fh, base, bodyBase, typical, top, peak: top + above, gPlus: tower.baseLevel + tower.levels - 1 };
}

export function podiumHeight(config: BuildingConfig): number {
  const p = config.podium;
  if (!p) return 0;
  return p.levels * (p.floorHeight ?? config.floorHeight ?? DEFAULT_FLOOR_HEIGHT);
}

export interface SceneBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** Plan centre; the viewer moves this to the world origin. */
  cx: number;
  cy: number;
  height: number;
  /** Deepest pile tip below ground (0 without piles). */
  depth: number;
  /** Bounding-sphere radius, used to frame the camera. */
  radius: number;
  /** World-space boxes (after centring) the camera must stay out of. */
  solids: THREE.Box3[];
}

export function pilePositions(config: BuildingConfig): Vec2[] {
  const spec = config.foundations?.piles;
  if (!spec) return [];
  const out: Vec2[] = [...(spec.positions ?? [])];
  if (spec.grid) {
    const { origin, spacing, count } = spec.grid;
    for (let i = 0; i < count[0]; i += 1) {
      for (let j = 0; j < count[1]; j += 1) out.push([origin[0] + i * spacing[0], origin[1] + j * spacing[1]]);
    }
  }
  return out;
}

export function computeBounds(config: BuildingConfig): SceneBounds {
  const pts: Vec2[] = [
    ...(config.site ?? []),
    ...(config.podium?.footprint ?? []),
    ...config.towers.flatMap((t) => t.footprint),
    ...(config.ramps ?? []).flatMap((r) => [r.from, r.to]),
  ];
  const b = bboxOf(pts.length ? pts : [[0, 0]]);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const height = Math.max(podiumHeight(config), ...config.towers.map((t) => towerLevels(config, t).peak));
  const radius = 0.5 * Math.hypot(b.maxX - b.minX, b.maxY - b.minY, height);

  const toWorldBox = (poly: Polygon, bottom: number, top: number) => {
    const p = bboxOf(poly);
    return new THREE.Box3(
      new THREE.Vector3(p.minX - cx, bottom, -(p.maxY - cy)),
      new THREE.Vector3(p.maxX - cx, top, -(p.minY - cy)),
    );
  };
  const solids = config.towers.map((t) => {
    const lv = towerLevels(config, t);
    return toWorldBox(t.footprint, 0, lv.peak);
  });
  if (config.podium) solids.push(toWorldBox(config.podium.footprint, 0, podiumHeight(config)));

  const depth = pilePositions(config).length ? (config.foundations?.piles?.depth ?? 0) : 0;
  return { ...b, cx, cy, height, depth, radius, solids };
}

/* ───────────────────────── Facade ───────────────────────── */

function baysFor(tower: TowerSpec, edgeIndex: number, len: number): BayType[] {
  const f = tower.facade;
  if (!f) return [];
  const explicit = f.edges?.[edgeIndex];
  if (explicit?.length) return explicit;
  if (len < f.bayWidth * 0.6 || !f.pattern.length) return ["wall"];
  const n = Math.max(1, Math.round(len / f.bayWidth));
  return Array.from({ length: n }, (_, i) => f.pattern[i % f.pattern.length]);
}

/* ───────────────────────── Scene geometry ───────────────────────── */

export interface TowerGeometry {
  spec: TowerSpec;
  levels: TowerLevels;
  body: THREE.BufferGeometry;
  lobby?: THREE.BufferGeometry;
  roof: THREE.BufferGeometry[];
  setback?: THREE.BufferGeometry;
  floorLines: THREE.BufferGeometry;
  mullions?: THREE.BufferGeometry;
  windows: THREE.Matrix4[];
  balconyGlass: THREE.Matrix4[];
  balconySlabs: THREE.Matrix4[];
  slots: THREE.Matrix4[];
  frame: THREE.Matrix4[];
}

export interface PodiumGeometry {
  height: number;
  body: THREE.BufferGeometry;
  floorLines?: THREE.BufferGeometry;
  openings: THREE.Matrix4[];
  plaza?: THREE.BufferGeometry;
  lawn?: THREE.BufferGeometry;
  poolRim?: THREE.BufferGeometry;
  water?: THREE.BufferGeometry;
  paving?: THREE.BufferGeometry;
  beds?: THREE.BufferGeometry;
  pavilion?: THREE.BufferGeometry;
  pavilionGlass?: THREE.BufferGeometry;
  canopies: THREE.Matrix4[];
  trunks: THREE.Matrix4[];
}

export interface BuildingGeometry {
  towers: TowerGeometry[];
  podium?: PodiumGeometry;
  ramps?: THREE.BufferGeometry;
  piles: THREE.Matrix4[];
  pileGeometry: THREE.BufferGeometry;
  site?: THREE.Vector3[];
  /** Shared unit geometries for instancing. */
  unitBox: THREE.BoxGeometry;
  canopy: THREE.BufferGeometry;
  trunk: THREE.BufferGeometry;
  dispose: () => void;
}

function merged(list: THREE.BufferGeometry[]): THREE.BufferGeometry | undefined {
  if (!list.length) return undefined;
  // Extrude and shape geometries differ in attributes (uv groups); keep position + normal.
  const clean = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", n.getAttribute("position"));
    if (!n.getAttribute("normal")) n.computeVertexNormals();
    out.setAttribute("normal", n.getAttribute("normal"));
    return out;
  });
  const m = mergeGeometries(clean, false) ?? undefined;
  list.forEach((g) => g.dispose());
  clean.forEach((g) => g.dispose());
  return m;
}

function buildTower(config: BuildingConfig, spec: TowerSpec): TowerGeometry {
  const lv = towerLevels(config, spec);
  const fp = spec.footprint;
  const detailed = spec.style === "detailed";
  const geo: TowerGeometry = {
    spec,
    levels: lv,
    body: extrude(fp, lv.bodyBase, lv.top + (detailed ? PARAPET : 0)),
    roof: (spec.roof ?? []).map((r) => extrude(r.footprint, lv.top, lv.top + r.height)),
    floorLines: ringLines(
      fp,
      Array.from({ length: Math.max(0, lv.typical - 1) }, (_, i) => lv.bodyBase + (i + 1) * lv.fh),
      detailed ? 0.03 : 0.02,
    ),
    windows: [],
    balconyGlass: [],
    balconySlabs: [],
    slots: [],
    frame: [],
  };

  const edges = edgesOf(fp);

  if (spec.lobby && lv.bodyBase > lv.base) {
    geo.lobby = extrude(fp, lv.base, lv.bodyBase);
    const pos: number[] = [];
    edges.forEach((e) => {
      const n = Math.max(1, Math.round(e.len / 2));
      for (let k = 1; k < n; k += 1) {
        const x = e.a[0] + e.dir[0] * (e.len * k) / n + e.normal[0] * 0.04;
        const y = e.a[1] + e.dir[1] * (e.len * k) / n + e.normal[1] * 0.04;
        pos.push(x, lv.base, -y, x, lv.bodyBase, -y);
      }
    });
    geo.mullions = new THREE.BufferGeometry();
    geo.mullions.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  }

  if (detailed && spec.facade) {
    const typH = lv.typical * lv.fh;
    edges.forEach((e, i) => {
      const bays = baysFor(spec, i, e.len);
      if (!bays.length) return;
      const w = e.len / bays.length;
      bays.forEach((bay, j) => {
        const along = w * (j + 0.5);
        if (bay === "slot") {
          geo.slots.push(onEdge(e, along, 0.02, lv.bodyBase + typH / 2, w * 0.7, typH, 0.12));
          return;
        }
        if (bay === "wall") return;
        for (let l = 0; l < lv.typical; l += 1) {
          const y0 = lv.bodyBase + l * lv.fh;
          if (bay === "window") {
            geo.windows.push(onEdge(e, along, 0.03, y0 + lv.fh * 0.5, w * 0.62, lv.fh * 0.58, 0.1));
          } else {
            // Recessed glazing, a slab lip and a green glass balustrade.
            geo.windows.push(onEdge(e, along, 0.03, y0 + lv.fh * 0.5, w * 0.8, lv.fh * 0.7, 0.1));
            geo.balconySlabs.push(onEdge(e, along, 0.5, y0 + 0.1, w * 0.92, 0.2, 1));
            geo.balconyGlass.push(onEdge(e, along, 0.97, y0 + 0.2 + lv.fh * 0.36, w * 0.88, lv.fh * 0.72, 0.06));
          }
        }
      });
    });
  }

  const crown = spec.crown;
  if (crown && crown.type === "frame") {
    const cfp = crown.footprint ?? fp;
    const s = crown.spacing ?? 3;
    const H = crown.height;
    const base = lv.top + (detailed ? PARAPET : 0);
    edgesOf(cfp).forEach((e) => {
      const n = Math.max(1, Math.round(e.len / s));
      for (let k = 0; k < n; k += 1) geo.frame.push(onEdge(e, (e.len * k) / n, 0, base + H / 2, 0.35, H, 0.35));
      [0.5, 1].forEach((f) => geo.frame.push(onEdge(e, e.len / 2, 0, base + H * f - 0.14, e.len, 0.28, 0.28)));
    });
    // Top beams span the crown's bounding box front to back.
    const b = bboxOf(cfp);
    const nx = Math.max(1, Math.round((b.maxX - b.minX) / s));
    for (let k = 1; k < nx; k += 1) {
      const x = b.minX + ((b.maxX - b.minX) * k) / nx;
      geo.frame.push(boxAt(x, base + H - 0.14, -(b.minY + b.maxY) / 2, 0.28, 0.28, b.maxY - b.minY));
    }
  } else if (crown && crown.type === "setback") {
    geo.setback = extrude(offsetPolygon(crown.footprint ?? fp, -(crown.inset ?? 2)), lv.top, lv.top + crown.height);
  }

  return geo;
}

function buildPodium(config: BuildingConfig): PodiumGeometry | undefined {
  const p = config.podium;
  if (!p) return undefined;
  const fh = p.floorHeight ?? config.floorHeight ?? DEFAULT_FLOOR_HEIGHT;
  const H = p.levels * fh;
  const out: PodiumGeometry = {
    height: H,
    body: extrude(p.footprint, 0, H),
    floorLines:
      p.levels > 1 ? ringLines(p.footprint, Array.from({ length: p.levels - 1 }, (_, i) => (i + 1) * fh)) : undefined,
    openings: [],
    canopies: [],
    trunks: [],
  };

  if (p.openings) {
    const { height, sill = 0.4 } = p.openings;
    edgesOf(p.footprint).forEach((e) => {
      if (e.len < 4) return;
      out.openings.push(onEdge(e, e.len / 2, 0.03, sill + height / 2, e.len - 2, height, 0.1));
    });
  }

  const plaza: THREE.BufferGeometry[] = [];
  const lawn: THREE.BufferGeometry[] = [];
  const rim: THREE.BufferGeometry[] = [];
  const water: THREE.BufferGeometry[] = [];
  const paving: THREE.BufferGeometry[] = [];
  const beds: THREE.BufferGeometry[] = [];
  const pavilion: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];

  (p.features ?? []).forEach((f) => {
    switch (f.type) {
      case "plaza":
        plaza.push(flat(f.polygon, H + 0.05));
        break;
      case "lawn":
        lawn.push(flat(f.polygon, H + 0.09));
        break;
      case "pool":
        rim.push(extrude(offsetPolygon(f.polygon, f.rim ?? 0.8), H, H + 0.3));
        water.push(flat(f.polygon, H + 0.36));
        break;
      case "planter": {
        const [x, y] = f.center;
        const base = new THREE.CylinderGeometry(f.radius, f.radius, 0.35, 48);
        base.translate(x, H + 0.175, -y);
        paving.push(base);
        const r = f.bed ?? f.radius * 0.55;
        const bed = new THREE.CylinderGeometry(r, r, 0.55, 40);
        bed.translate(x, H + 0.275, -y);
        beds.push(bed);
        break;
      }
      case "pavilion":
        pavilion.push(extrude(f.polygon, H, H + f.height));
        glass.push(extrude(offsetPolygon(f.polygon, 0.06), H + 0.5, H + Math.max(1, f.height - 0.9)));
        break;
      case "tree": {
        const size = f.size ?? 1.8;
        const [x, y] = f.position;
        out.trunks.push(boxAt(x, H + size * 0.6, -y, 1, size * 1.2, 1));
        out.canopies.push(boxAt(x, H + size * 1.4, -y, size, size, size));
        break;
      }
      default:
        break;
    }
  });

  out.plaza = merged(plaza);
  out.lawn = merged(lawn);
  out.poolRim = merged(rim);
  out.water = merged(water);
  out.paving = merged(paving);
  out.beds = merged(beds);
  out.pavilion = merged(pavilion);
  out.pavilionGlass = merged(glass);
  return out;
}

/** Ramp: the side profile (a trapezoid) extruded across the ramp width. */
function buildRamp(r: { from: Vec2; to: Vec2; width: number; fromHeight: number; toHeight: number }) {
  const dx = r.to[0] - r.from[0];
  const dy = r.to[1] - r.from[1];
  const len = Math.hypot(dx, dy) || 1;
  const shape = new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(len, 0),
    new THREE.Vector2(len, Math.max(0.05, r.toHeight)),
    new THREE.Vector2(0, Math.max(0.05, r.fromHeight)),
  ]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: r.width, bevelEnabled: false });
  g.translate(0, 0, -r.width / 2);
  g.rotateY(Math.atan2(dy, dx));
  g.translate(r.from[0], 0, -r.from[1]);
  return g;
}

export function buildGeometry(config: BuildingConfig): BuildingGeometry {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const canopy = new THREE.IcosahedronGeometry(1, 1);
  const trunk = new THREE.CylinderGeometry(0.12, 0.16, 1, 6);
  const piles = config.foundations?.piles;
  const pileGeometry = new THREE.CylinderGeometry(
    (piles?.diameter ?? 0.9) / 2,
    (piles?.diameter ?? 0.9) / 2,
    piles?.depth ?? 20,
    14,
  );

  const towers = config.towers.map((t) => buildTower(config, t));
  const podium = buildPodium(config);
  const ramps = merged((config.ramps ?? []).map(buildRamp));
  const pileMatrices = pilePositions(config).map(([x, y]) => boxAt(x, -(piles?.depth ?? 20) / 2, -y, 1, 1, 1));
  const site = config.site?.length
    ? [...config.site, config.site[0]].map(([x, y]) => new THREE.Vector3(x, 0.06, -y))
    : undefined;

  const dispose = () => {
    const all: (THREE.BufferGeometry | undefined)[] = [unitBox, canopy, trunk, pileGeometry, ramps];
    towers.forEach((t) => all.push(t.body, t.lobby, t.setback, t.floorLines, t.mullions, ...t.roof));
    if (podium) {
      all.push(
        podium.body,
        podium.floorLines,
        podium.plaza,
        podium.lawn,
        podium.poolRim,
        podium.water,
        podium.paving,
        podium.beds,
        podium.pavilion,
        podium.pavilionGlass,
      );
    }
    all.forEach((g) => g?.dispose());
  };

  return { towers, podium, ramps, piles: pileMatrices, pileGeometry, site, unitBox, canopy, trunk, dispose };
}
