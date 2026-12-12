import type { Project } from "../types";

const project: Project = {
  slug: "kolshet-forestville",
  order: 4,
  title: "Kolshet — Forestville (ORL)",
  location: "Thane West, Mumbai",
  country: "India",
  sector: "high-rise",
  role: "BIM Engineer — modelling & 4D",
  lod: "350",
  tools: ["Revit", "BIM 360", "Navisworks", "Synchro 4D Pro"],
  disciplines: ["Architecture", "Structure"],
  summary:
    "Residential towers up to 60 storeys: LOD 350 models, AIM parameters and 4D baseline vs actual.",
  challenge:
    "A residential development of towers up to 60 storeys across roughly 18 acres, including a landscaped podium. The models had to serve design coordination, carry asset information for the client, and support construction planning — three audiences with different needs from the same data.",
  contribution:
    "Built the architectural and structural models from scratch to LOD 350, covering typical and refuge floors. Configured shared and project parameters for asset information modelling (AIM). Linked the model to the programme in Synchro 4D Pro and produced baseline and planned-versus-actual simulations so progress could be compared against plan.",
  outcome:
    "Models that carried coordination geometry and asset data together, and 4D simulations that showed the site team where progress was diverging from the baseline. The planned-versus-actual view turned the programme from a spreadsheet into something the whole team could read at a glance.",
  stats: [
    { value: "60", label: "Storeys" },
    { value: "18", label: "Acres" },
  ],
  schematic: { towers: 3, levels: 60 },
  gallery: [],
  model: {
    kind: "parametric",
    towers: [{ levels: 57, podium: 3, footprint: [26, 18] }],
  },
  confidential: false,
};

export default project;
