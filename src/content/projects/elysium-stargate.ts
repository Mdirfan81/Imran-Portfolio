import type { Project } from "../types";

const project: Project = {
  slug: "elysium-stargate",
  order: 1,
  title: "Elysium — UAE Stargate",
  location: "Abu Dhabi",
  country: "UAE",
  sector: "data-centre",
  role: "Senior BIM Modeler",
  lod: "400–500",
  tools: ["Revit", "AutoCAD", "Revizto", "ACC", "Dynamo", "Morta", "Aconex"],
  disciplines: ["Architecture", "Structure"],
  summary:
    "Construction-ready architecture and structure for a mission-critical AI data centre, G+1+Roof.",
  challenge:
    "A mission-critical data centre delivered on a fast-track programme. Architecture and structure had to reach fabrication-ready detail from the IFC drawing set while the design was still moving, and every package needed to pass coordination before it reached site. Small modelling errors in a facility like this become expensive site problems, so model quality and turnaround mattered equally.",
  contribution:
    "Modelled architecture and structure to LOD 400–500 and produced shop drawings from the IFC inputs. Allocated tasks across the modelling team and ran model QA/QC before every issue. Coordinated in Revizto — clash detection, issue tracking and cross-discipline review — and used Dynamo to automate repetitive modelling so the team's hours went into detail rather than repetition.",
  outcome:
    "Construction-ready models and shop drawings issued for the team's packages through ACC. Because the facility is mission-critical, models, drawings and renders are not published here until the client approves them. A walkthrough of the approach, the QA/QC checklist and the coordination workflow is available on request in an interview.",
  stats: [
    { value: "400–500", label: "LOD" },
    { value: "G+1+R", label: "Levels" },
  ],
  schematic: { towers: 0, levels: 2 },
  gallery: [],
  confidential: true,
};

export default project;
