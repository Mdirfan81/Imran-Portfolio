import type { Project } from "../types";

const project: Project = {
  slug: "120-sky-height",
  order: 2,
  title: "120 Sky Height",
  location: "Lokhandwala, Andheri West, Mumbai",
  country: "India",
  sector: "high-rise",
  role: "BIM Engineer — architecture & structure",
  lod: "350",
  tools: ["Revit", "BIM 360", "Navisworks"],
  disciplines: ["Architecture", "Structure", "MEP"],
  summary:
    "29-storey luxury residential: federated arch + structure model, GFC sheets, BOQ and clash matrix.",
  challenge:
    "A 29-storey luxury residential scheme with ground, podium, typical, refuge and penthouse floors, including four-bedroom apartments and penthouses. Each floor type carried its own structural and architectural logic, and the team needed one federated model that could produce good-for-construction sheets, quantities and coordination reports without drifting out of step.",
  contribution:
    "Built the architectural and structural model from concept to LOD 350 as one federated Revit model. Produced the GFC drawing sheets and the bill of quantities directly from the model. Ran BIM 360 as the common data environment and led clash detection across architecture, structure and MEP in Navisworks, tracking results in a discipline clash matrix.",
  outcome:
    "A single coordinated model that issued GFC sheets, BOQ and clash reports from the same source, so drawings and quantities stayed consistent through design changes. Clashes were tracked by discipline pair and closed before drawings were issued for construction, keeping coordination issues off site.",
  stats: [
    { value: "29", label: "Storeys" },
    { value: "350", label: "LOD" },
  ],
  // BIM model view of the G+28 tower, podium and piles; click to enlarge.
  cover: { src: "/media/120-sky-height-bim.svg", illustrative: true, vector: { width: 1000, height: 862 } },
  schematic: { towers: 2, levels: 29 },
  gallery: [],
  // 3D model built from src/data/models/120-sky-height.ts.
  model: { kind: "building", id: "120-sky-height" },
  confidential: false,
};

export default project;
