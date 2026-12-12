import type { BuildingConfig } from "../../types/building";

/**
 * 120 Sky Height: G+28 residential tower on a 3-level podium, with a ghosted
 * neighbouring tower, podium deck landscape, car ramp and pile foundations.
 *
 * Read off the BIM model view (public/media/120-sky-height-bim.svg). The
 * drawing's floor lines are 15.1 px per 3.2 m storey, which sets the scale;
 * plan sizes come out on round metres, so they are kept as measured.
 * Origin: the podium's front-left corner at ground level.
 */
const config: BuildingConfig = {
  id: "120-sky-height",
  name: "120 Sky Height",
  floorHeight: 3.2,

  site: [
    [-44, 8],
    [-6, -10],
    [102, -10],
    [158, 14],
    [158, 36],
    [114, 54],
    [-28, 54],
    [-44, 34],
  ],

  podium: {
    footprint: [
      [0, 0],
      [90, 0],
      [106, 10],
      [106, 44],
      [-26, 44],
      [-34, 32],
      [-34, 14],
    ],
    levels: 3,
    floorHeight: 3.2,
    openings: { height: 2.2, sill: 0.5 },
    features: [
      { type: "plaza", polygon: [[14, 2], [42, 2], [42, 42], [14, 42]] },
      { type: "plaza", polygon: [[78, 3], [89, 3], [104, 11], [104, 42], [78, 42]] },
      { type: "plaza", polygon: [[-31, 13], [-18, 8], [-18, 41], [-24, 41], [-31, 31]] },
      { type: "pool", polygon: [[-4, 3.5], [12, 3.5], [12, 8.7], [-4, 8.7]], rim: 0.9 },
      { type: "lawn", polygon: [[44, 4], [78, 4], [78, 13], [44, 13]] },
      { type: "planter", center: [28, 26], radius: 7.5, bed: 4.2 },
      { type: "planter", center: [92, 24], radius: 5.5, bed: 3 },
      { type: "pavilion", polygon: [[17, 4], [36, 4], [36, 13], [17, 13]], height: 4.2 },
      ...(
        [
          [-28, 26],
          [-24, 16],
          [16, 37],
          [-10, 5],
          [8, 3.5],
          [40, 16],
          [82, 37],
          [48, 8],
          [100, 37],
          [56, 7],
          [66, 8],
          [85, 15],
          [74, 7],
          [99, 16],
          [83, 6],
        ] as const
      ).map(([x, y]) => ({ type: "tree" as const, position: [x, y] as [number, number], size: 1.8 })),
    ],
  },

  towers: [
    {
      id: "main",
      name: "120 Sky Height",
      // Three blocks: 11 m and 12 m wings either side of a 9 m bay set back 3 m.
      footprint: [
        [44, 16],
        [55, 16],
        [55, 19],
        [64, 19],
        [64, 16],
        [76, 16],
        [76, 40],
        [44, 40],
      ],
      baseLevel: 3,
      levels: 26,
      style: "detailed",
      lobby: true,
      lobbyHeight: 4,
      facade: {
        bayWidth: 2.7,
        pattern: ["window", "balcony", "window", "window"],
        edges: {
          0: ["window", "balcony", "balcony", "window"],
          1: ["wall"],
          2: ["window", "slot", "window"],
          3: ["wall"],
          4: ["window", "balcony", "wall", "balcony", "window"],
          5: ["window", "window", "balcony", "window", "slot", "window", "balcony", "window", "window"],
          7: ["window", "window", "balcony", "window", "slot", "window", "balcony", "window", "window"],
        },
      },
      // Open frame over the east wing only, as in the model view.
      crown: {
        type: "frame",
        height: 8,
        spacing: 3,
        footprint: [
          [64, 16],
          [76, 16],
          [76, 40],
          [64, 40],
        ],
      },
      roof: [
        {
          footprint: [
            [50, 22],
            [66, 22],
            [66, 35],
            [50, 35],
          ],
          height: 5,
        },
      ],
    },
    {
      id: "context",
      name: "Neighbouring tower",
      footprint: [
        [-17, 11],
        [-5, 11],
        [-5, 13.5],
        [1, 13.5],
        [1, 11],
        [13, 11],
        [13, 23],
        [10.5, 23],
        [10.5, 29],
        [13, 29],
        [13, 41],
        [1, 41],
        [1, 38.5],
        [-5, 38.5],
        [-5, 41],
        [-17, 41],
        [-17, 29],
        [-14.5, 29],
        [-14.5, 23],
        [-17, 23],
      ],
      baseLevel: 3,
      levels: 32,
      style: "context",
      roof: [
        {
          footprint: [
            [-11, 17],
            [7, 17],
            [7, 35],
            [-11, 35],
          ],
          height: 7,
        },
      ],
    },
  ],

  ramps: [{ from: [106, 25.5], to: [148, 25.5], width: 9, fromHeight: 4.8, toHeight: 0 }],

  foundations: {
    piles: { grid: { origin: [46, 19.2], spacing: [5.5, 6], count: [6, 4] }, depth: 30, diameter: 0.9 },
  },

  labels: [{ towerId: "main", text: "G+28" }],
};

export default config;
