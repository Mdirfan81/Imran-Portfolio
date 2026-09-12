import { create } from "zustand";
import { SECTIONS } from "../config/sections";

/**
 * THE BRIDGE.
 *
 * `sceneState` is a plain mutable object — deliberately NOT React state and
 * NOT a zustand store. GSAP tweens its numeric fields 60x/sec during scroll;
 * `useFrame` reads them. Nothing in the React tree subscribes, so the scroll
 * loop produces exactly zero re-renders and zero layout thrash.
 *
 * Rule: GSAP writes, useFrame reads. Never the other way around.
 */
export interface SceneCamera {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

export interface SceneLayers {
  /** Raft, pile caps, plinth beams, ground slab. 1 = opaque, 0 = culled. */
  foundation: number;
  /** Vertical frame. */
  columns: number;
  /** Primary beams on both axes. */
  beams: number;
  /** Floor plates. */
  slabs: number;
}

export interface SceneState {
  camera: SceneCamera;
  layers: SceneLayers;
  /** World-Y of the horizontal section cut. 999 disables clipping. */
  cutHeight: number;
  /** 0 → 1 across the whole page, for ambient effects. */
  progress: number;
}

const first = SECTIONS[0];

export const sceneState: SceneState = {
  camera: {
    px: first.camera.position[0],
    py: first.camera.position[1],
    pz: first.camera.position[2],
    tx: first.camera.target[0],
    ty: first.camera.target[1],
    tz: first.camera.target[2],
    fov: first.camera.fov,
  },
  layers: { ...first.layers },
  cutHeight: first.cutHeight,
  progress: 0,
};

/** Reset helper — used on route change or reduced-motion jumps. */
export function applySection(index: number): void {
  const s = SECTIONS[Math.max(0, Math.min(SECTIONS.length - 1, index))];
  sceneState.camera.px = s.camera.position[0];
  sceneState.camera.py = s.camera.position[1];
  sceneState.camera.pz = s.camera.position[2];
  sceneState.camera.tx = s.camera.target[0];
  sceneState.camera.ty = s.camera.target[1];
  sceneState.camera.tz = s.camera.target[2];
  sceneState.camera.fov = s.camera.fov;
  sceneState.layers.foundation = s.layers.foundation;
  sceneState.layers.columns = s.layers.columns;
  sceneState.layers.beams = s.layers.beams;
  sceneState.layers.slabs = s.layers.slabs;
  sceneState.cutHeight = s.cutHeight;
}

/* ─────────────────────────────────────────────────────────────
   Discrete UI state. Updates ~8 times per full page scroll, so
   React re-renders here are cheap and correct.
   ───────────────────────────────────────────────────────────── */
interface UIStore {
  activeIndex: number;
  quality: "high" | "low";
  setActiveIndex: (index: number) => void;
  setQuality: (quality: "high" | "low") => void;
}

export const useUIStore = create<UIStore>((set) => ({
  activeIndex: 0,
  quality: "high",
  setActiveIndex: (activeIndex) =>
    set((state) =>
      state.activeIndex === activeIndex ? state : { activeIndex },
    ),
  setQuality: (quality) => set({ quality }),
}));

export default sceneState;
