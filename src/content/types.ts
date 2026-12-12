/**
 * Project content model (requirements §9). One file per project in
 * src/content/projects/<slug>.ts — the file name is the URL slug.
 * Adding a project needs that file and its assets, no other code change.
 */
export type Sector = "data-centre" | "high-rise" | "metro" | "villas";
export type Discipline = "Architecture" | "Structure" | "MEP";

export interface ParametricTower {
  /** Storeys above the podium. */
  levels: number;
  /** Podium storeys (wider plate). */
  podium: number;
  /** Tower plate width (x) and depth (z) in metres. */
  footprint: [number, number];
  /** Plan offset of this tower from the site origin, metres. */
  offset?: [number, number];
}

export type ProjectModel =
  | {
      /** Representative massing built in the browser; labelled as such. */
      kind: "parametric";
      towers: ParametricTower[];
    }
  | {
      /**
       * Real export (Revit → glTF, Draco/Meshopt, < 4 MB) in public/models.
       * Name nodes with "ARCH" / "STR" / "MEP" and "L01", "L02"… so the
       * discipline toggles and exploded view can find them.
       */
      kind: "glb";
      src: string;
    }
  | {
      /**
       * Building config in src/data/models/<id>.ts, rendered by the BIM
       * building viewer. Adds a 2D / 3D toggle to the project card.
       */
      kind: "building";
      id: string;
    };

export interface GalleryItem {
  /** Media stem in public/media, e.g. "s1" → s1_1600.avif / s1_800.webp. */
  src: string;
  caption: string;
  kind: "model" | "drawing" | "render" | "table";
  /** AI or stand-in image — must be captioned "Illustrative image" (§12 D). */
  illustrative?: boolean;
  /** Full URL of a single file (e.g. an SVG), used instead of the media stem. */
  url?: string;
  width: number;
  height: number;
}

export interface ClashMatrix {
  disciplines: string[];
  /** counts[row][col] — clashes between discipline row and column. */
  counts: number[][];
}

export interface Project {
  slug: string;
  /** Sort order in the grid and prev / next navigation. */
  order: number;
  title: string;
  client?: string;
  location: string;
  country: string;
  sector: Sector;
  role: string;
  lod: string;
  tools: string[];
  disciplines: Discipline[];
  /** One-line card summary. */
  summary: string;
  /** Case study overview, 60–80 words each. */
  challenge: string;
  contribution: string;
  outcome: string;
  stats: { label: string; value: string }[];
  /**
   * Media stem for the cover. Without one, a schematic SVG is drawn.
   * With `vector`, `src` is the full path of an SVG in public/ and the
   * drawing is shown whole on the blueprint background.
   */
  cover?: { src: string; illustrative?: boolean; vector?: { width: number; height: number } };
  /** Drives the schematic cover and parametric model when no image exists. */
  schematic: { towers: number; levels: number };
  gallery: GalleryItem[];
  model?: ProjectModel;
  video?: { src: string; poster?: string; captions?: string };
  panorama?: string;
  clashMatrix?: ClashMatrix;
  /** No model or drawings are shown; an "available on request" note instead. */
  confidential: boolean;
}

export const SECTOR_LABEL: Record<Sector, string> = {
  "data-centre": "Data centre",
  "high-rise": "High-rise",
  metro: "Metro",
  villas: "Villas & low-rise",
};
