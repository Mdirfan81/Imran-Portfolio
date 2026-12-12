import type { Project } from "../types";

const project: Project = {
  slug: "lodha-marq",
  order: 5,
  title: "Lodha Marq",
  location: "Mumbai",
  country: "India",
  sector: "high-rise",
  role: "BIM Engineer — structural model",
  lod: "350",
  tools: ["Revit", "BIM 360", "Navisworks"],
  disciplines: ["Structure"],
  summary: "35- and 30-storey Sale and Rehab towers: full structural model at LOD 350.",
  challenge:
    "Two towers on one site — a 35-storey Sale tower and a 30-storey Rehab tower — each with ground, service, typical, refuge and penthouse floors. The structure changes character at every transfer and refuge level, and both towers had to be coordinated with MEP services that were designed in parallel.",
  contribution:
    "Built the full structural model of both towers from scratch to LOD 350 as a federated Revit model. Managed submissions through BIM 360 and ran MEP clash coordination across both towers in Navisworks, issuing clash reports back to the services designers and tracking each one to closure.",
  outcome:
    "A federated structural model of both towers that the services team could coordinate against, with clashes caught and resolved in the model before drawings were issued. Elevations and 3D structural views from the model gave a clear read of the frame at every floor type.",
  stats: [
    { value: "35 + 30", label: "Storeys" },
    { value: "350", label: "LOD" },
  ],
  cover: { src: "c-lodha-marq", illustrative: true },
  schematic: { towers: 2, levels: 35 },
  gallery: [],
  confidential: false,
};

export default project;
