/**
 * Building config for the 3D viewer. One data file per project in
 * src/data/models/<project-id>.ts: adding a building needs that file only,
 * no rendering code.
 *
 * Units are metres. Plan coordinates are [x, y]: x to the right along the
 * main frontage, y going back from it. Height is up. Polygons may run either
 * way round; edge i runs from point i to point i + 1.
 */
export type Vec2 = [number, number];
export type Polygon = Vec2[];

/** What fills one facade bay on every typical floor. */
export type BayType = "window" | "balcony" | "wall" | "slot";

export interface FacadeSpec {
  /** Target bay width; each edge is split into whole bays of about this size. */
  bayWidth: number;
  /** Repeats along any edge that has no entry in `edges`. */
  pattern: BayType[];
  /** Exact bays for an edge, keyed by edge index, spread evenly along it. */
  edges?: Record<number, BayType[]>;
}

export interface CrownSpec {
  /** frame: open posts and rails; setback: a smaller solid storey; none. */
  type: "frame" | "setback" | "none";
  height: number;
  /** Part of the roof the crown covers. Defaults to the tower footprint. */
  footprint?: Polygon;
  /** frame: post spacing in metres (default 3). */
  spacing?: number;
  /** setback: inset from the edge in metres (default 2). */
  inset?: number;
}

/** Plant room, lift overrun, water tank: a plain box on the roof. */
export interface RoofStructure {
  footprint: Polygon;
  height: number;
}

export interface TowerSpec {
  id: string;
  /** Shown in the hover tooltip. */
  name: string;
  footprint: Polygon;
  /** Level the tower starts on: 0 is ground, 3 sits on a 3-level podium. */
  baseLevel: number;
  /** Storeys in the tower itself, lobby included. */
  levels: number;
  /** detailed: full BIM colours and facade. context: grey ghost, edges only. */
  style: "detailed" | "context";
  /** Overrides the config's floor-to-floor height. */
  floorHeight?: number;
  facade?: FacadeSpec;
  /** Glass ground storey of the tower. */
  lobby?: boolean;
  /** Lobby storey height (default: floor height). */
  lobbyHeight?: number;
  crown?: CrownSpec;
  roof?: RoofStructure[];
}

export type PodiumFeature =
  | { type: "pool"; polygon: Polygon; /** coping width, m */ rim?: number }
  | { type: "plaza"; polygon: Polygon }
  | { type: "lawn"; polygon: Polygon }
  | { type: "planter"; center: Vec2; radius: number; /** planted bed radius */ bed?: number }
  | { type: "tree"; position: Vec2; /** canopy radius, m */ size?: number }
  | { type: "pavilion"; polygon: Polygon; height: number };

export interface PodiumSpec {
  footprint: Polygon;
  levels: number;
  floorHeight?: number;
  color?: string;
  /** Dark band of openings (car park, retail) on the ground storey. */
  openings?: { height: number; sill?: number };
  features?: PodiumFeature[];
}

/** Straight ramp, e.g. a car park ramp from the podium down to the street. */
export interface RampSpec {
  from: Vec2;
  to: Vec2;
  width: number;
  fromHeight: number;
  toHeight: number;
}

export interface PileSpec {
  /** Explicit pile positions … */
  positions?: Vec2[];
  /** … and/or a regular grid: first pile, spacing [x, y], count [x, y]. */
  grid?: { origin: Vec2; spacing: Vec2; count: [number, number] };
  depth: number;
  diameter: number;
}

export interface BuildingLabel {
  towerId: string;
  /** Defaults to "G+n" worked out from the tower's levels. */
  text?: string;
}

export interface BuildingConfig {
  id: string;
  name: string;
  /** Floor-to-floor height, default 3.2 m. */
  floorHeight?: number;
  /** Site boundary, drawn as a dashed line on the ground. */
  site?: Polygon;
  podium?: PodiumSpec;
  towers: TowerSpec[];
  ramps?: RampSpec[];
  foundations?: { piles?: PileSpec };
  /** Height markers. */
  labels?: BuildingLabel[];
}
