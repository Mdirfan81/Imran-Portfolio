import * as THREE from "three";

/** BIM view colours, taken from the project's model view. */
export const BIM = {
  body: "#dcd8ce",
  window: "#2f3d49",
  balcony: "#75b887",
  slot: "#67645f",
  lobby: "#618bb0",
  frame: "#efe9dc",
  podium: "#e0a9a3",
  opening: "#7d6569",
  pile: "#2bc957",
  context: "#bec5cd",
  plaza: "#c9ced5",
  paving: "#d7dbe0",
  bed: "#9fd5a6",
  rim: "#e9eef2",
  water: "#4fc3cc",
  lawn: "#a9d8a8",
  tree: "#5fb36b",
  trunk: "#6b5a45",
  pavilion: "#ce857e",
  glass: "#506f8a",
  ramp: "#d3d8de",
  edge: "#141820",
  contextEdge: "#e8f0f8",
  highlight: "#38bdf8",
  site: "#3fb6e8",
} as const;

export type BuildingMaterials = ReturnType<typeof createMaterials>;

/**
 * One set per viewer. Every material shares the viewer's clipping plane,
 * which the intro animation raises to build the model floor by floor.
 */
export function createMaterials(clip: THREE.Plane) {
  const clippingPlanes = [clip];
  const lambert = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) =>
    new THREE.MeshLambertMaterial({ color, clippingPlanes, ...extra });
  // Push large faces back a little so floor lines and panels never z-fight.
  const behind = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const line = (color: string, opacity = 1) =>
    new THREE.LineBasicMaterial({ color, clippingPlanes, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

  const m = {
    body: lambert(BIM.body, behind),
    window: lambert(BIM.window),
    balcony: lambert(BIM.balcony, { emissive: "#0d2616" }),
    slot: lambert(BIM.slot),
    lobby: lambert(BIM.lobby, { emissive: "#0a1a2a", ...behind }),
    frame: lambert(BIM.frame),
    podium: lambert(BIM.podium, behind),
    opening: lambert(BIM.opening),
    context: lambert(BIM.context, { transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
    pile: lambert(BIM.pile, { emissive: "#0b3d1c" }),
    plaza: lambert(BIM.plaza),
    paving: lambert(BIM.paving),
    bed: lambert(BIM.bed),
    rim: lambert(BIM.rim),
    water: lambert(BIM.water, { emissive: "#0d3a3d" }),
    lawn: lambert(BIM.lawn),
    tree: lambert(BIM.tree, { emissive: "#0c2410" }),
    trunk: lambert(BIM.trunk),
    pavilion: lambert(BIM.pavilion, behind),
    glass: lambert(BIM.glass),
    ramp: lambert(BIM.ramp, { side: THREE.DoubleSide }),
    floorLine: line("#a9a69e"),
    podiumLine: line("#a16862"),
    mullion: line("#c3ccd3", 0.8),
    contextLine: line(BIM.contextEdge, 0.12),
    /** Solid fill seen through the cut while floors rise, like a section. */
    cap: new THREE.MeshBasicMaterial({ color: BIM.highlight, side: THREE.BackSide, clippingPlanes }),
  };
  return {
    ...m,
    dispose: () => Object.values(m).forEach((mat) => mat.dispose()),
  };
}
