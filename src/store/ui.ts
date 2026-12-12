import { create } from "zustand";

/**
 * Discrete UI state only. Continuous scroll values never pass through React —
 * the film player writes straight to the canvas and the DOM.
 */
interface UIState {
  /** "low" after sustained slow frames: mobile frame set, no tilt (§8). */
  quality: "high" | "low";
  activeSection: string;
  loaderDone: boolean;
  setQuality: (q: "high" | "low") => void;
  setActiveSection: (id: string) => void;
  setLoaderDone: () => void;
}

export const useUI = create<UIState>((set) => ({
  quality: "high",
  activeSection: "top",
  loaderDone: false,
  setQuality: (quality) => set({ quality }),
  setActiveSection: (activeSection) =>
    set((s) => (s.activeSection === activeSection ? s : { activeSection })),
  setLoaderDone: () => set({ loaderDone: true }),
}));
