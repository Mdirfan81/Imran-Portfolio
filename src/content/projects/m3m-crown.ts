import type { Project } from "../types";

const project: Project = {
  slug: "m3m-crown",
  order: 3,
  title: "M3M Crown",
  location: "Sector 111, Gurugram",
  country: "India",
  sector: "high-rise",
  role: "BIM Engineer",
  lod: "350",
  tools: ["Revit", "ACC", "Navisworks"],
  disciplines: ["Architecture", "Structure"],
  summary:
    "14 towers on 16 acres: federated model, driveway coordination and unit models.",
  challenge:
    "Fourteen high-rise towers across a 16-acre site, with basements, non-tower areas, typical, refuge and terrace levels, and several apartment types from three to four-and-a-half bedrooms. At this scale the risk is fragmentation: separate tower models that disagree at the podium, the basements and the driveways that tie them together.",
  contribution:
    "Modelled architecture and structure and assembled the federated site model in ACC. Coordinated the driveway and ramp geometry across towers and basements, where tower models meet shared infrastructure. Built unit models for the apartment types and produced axonometric views of each so layouts could be reviewed without opening Revit.",
  outcome:
    "One federated model covering all fourteen towers, coordinated through ACC, with driveway clashes resolved in the model rather than on site. The unit axonometrics gave the design and sales teams a clear, consistent reference for every apartment type from the same source model.",
  stats: [
    { value: "14", label: "Towers" },
    { value: "16", label: "Acres" },
  ],
  cover: { src: "c-m3m-crown", illustrative: true },
  schematic: { towers: 4, levels: 22 },
  gallery: [],
  confidential: false,
};

export default project;
