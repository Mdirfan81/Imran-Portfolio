import type { SceneLayers } from "../store/sceneState";

export type Vec3 = [number, number, number];

export interface SectionDef {
  /** Used for the DOM anchor id: `#section-<id>`. */
  id: string;
  /** Drawing-sheet reference shown in the overlay. */
  sheet: string;
  label: string;
  camera: {
    position: Vec3;
    target: Vec3;
    fov: number;
  };
  layers: SceneLayers;
  /** World-Y of the section cut. 999 = no clipping. */
  cutHeight: number;
  /** Cut height the transition starts from — set it low to grow the building. */
  cutFrom?: number;
  /** GSAP ease for the transition INTO this section. */
  ease: string;
}

/**
 * The frame is G+15: roughly x[-6,6] z[-4,4] y[-2.5,38].
 * Camera keyframes are authored as a walkthrough: establish the full tower,
 * approach, strip the slabs back to the frame, cut a section, then withdraw.
 */
export const SECTIONS: SectionDef[] = [
  {
    id: "hero",
    sheet: "A-000",
    label: "Federated model",
    camera: { position: [52, 30, 60], target: [0, 17, 0], fov: 32 },
    layers: { foundation: 1, columns: 1, beams: 0.9, slabs: 0.8 },
    cutHeight: 999,
    ease: "power2.inOut",
  },
  {
    id: "profile",
    sheet: "A-001",
    label: "Project lead",
    camera: { position: [36, 20, 42], target: [0, 15, 0], fov: 32 },
    layers: { foundation: 1, columns: 1, beams: 0.85, slabs: 0.5 },
    cutHeight: 999,
    ease: "power2.inOut",
  },
  {
    id: "experience",
    sheet: "S-100",
    label: "Structural frame",
    camera: { position: [-32, 19, 36], target: [0, 17, 0], fov: 30 },
    layers: { foundation: 0.7, columns: 1, beams: 1, slabs: 0.2 },
    cutHeight: 999,
    ease: "power3.inOut",
  },
  {
    id: "skills",
    sheet: "M-200",
    label: "Framing detail",
    camera: { position: [-14, 8, 16], target: [0, 8, 0], fov: 28 },
    layers: { foundation: 1, columns: 1, beams: 1, slabs: 0.45 },
    cutHeight: 999,
    ease: "power2.inOut",
  },
  {
    id: "projects",
    sheet: "A-300",
    label: "Section cut",
    camera: { position: [22, 9, 24], target: [0, 8, 0], fov: 30 },
    layers: { foundation: 1, columns: 1, beams: 1, slabs: 0.9 },
    cutHeight: 14,
    ease: "power2.inOut",
  },
  {
    id: "sequencing",
    sheet: "4D-400",
    label: "Construction sequence",
    // Dollies in from outside and settles mid-storey in a clear bay,
    // looking down the length of the frame as it grows.
    camera: { position: [0, 6, 3.3], target: [0, 8.5, -22], fov: 50 },
    layers: { foundation: 1, columns: 1, beams: 1, slabs: 0.2 },
    // Grows from the foundation to above the roof across the section.
    cutFrom: -0.5,
    cutHeight: 42,
    ease: "power2.inOut",
  },
  {
    id: "contact",
    sheet: "A-999",
    label: "As-built",
    camera: { position: [50, 28, 58], target: [0, 17, 0], fov: 32 },
    layers: { foundation: 1, columns: 1, beams: 0.95, slabs: 0.9 },
    cutHeight: 999,
    ease: "power2.inOut",
  },
];

export default SECTIONS;
