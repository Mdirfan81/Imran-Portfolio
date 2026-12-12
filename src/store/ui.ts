import { create } from "zustand";

/**
 * Discrete UI state only. Continuous scroll values never pass through React —
 * the film player and GSAP write straight to the canvas and the DOM.
 */
interface UIState {
  /** "low" after sustained slow frames: mobile frame set, no tilt (§8). */
  quality: "high" | "low";
  activeSection: string;
  /** 0–1 load progress of Act 01 frames, drives the loader. */
  loadProgress: number;
  loaderDone: boolean;
  setQuality: (q: "high" | "low") => void;
  setActiveSection: (id: string) => void;
  setLoadProgress: (p: number) => void;
  setLoaderDone: () => void;
}

export const useUI = create<UIState>((set) => ({
  quality: "high",
  activeSection: "top",
  loadProgress: 0,
  loaderDone: false,
  setQuality: (quality) => set({ quality }),
  setActiveSection: (activeSection) =>
    set((s) => (s.activeSection === activeSection ? s : { activeSection })),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setLoaderDone: () => set({ loaderDone: true }),
}));
