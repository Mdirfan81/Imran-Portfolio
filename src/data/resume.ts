export interface Role {
  company: string;
  title: string;
  location: string;
  period: string;
  points: string[];
}

export interface Project {
  code: string;
  name: string;
  type: string;
  location: string;
  lod: string;
  tools: string[];
  summary: string;
  metrics: { value: string; label: string }[];
}

export interface SkillGroup {
  discipline: string;
  items: string[];
}

export const PROFILE = {
  name: "Mohammed Imran Khan",
  title: "Senior BIM & VDC Engineer",
  base: "Abu Dhabi, UAE",
  visa: "Employment visa, transferable",
  email: "mdimrankhan7411@gmail.com",
  linkedin: "linkedin.com/in/mdimran-khan",
  education:
    "B.E. Civil Engineering — Guru Nanak Dev Engineering College, 2018–2022",
  languages: ["English", "Hindi", "Urdu"],
  summary:
    "Five years modelling and coordinating LOD 100–500 architecture and structure across data centres, high-rise residential, metro rail and infrastructure in the UAE, Saudi Arabia, India and Singapore. Clash-free federated delivery, ISO 19650 workflows, and RFI turnaround cut by 40 percent.",
};

export const HEADLINE_METRICS = [
  { value: "5+", label: "Years delivering BIM", mono: "YRS" },
  { value: "100–500", label: "LOD range delivered", mono: "LOD" },
  { value: "40%", label: "Faster RFI response", mono: "RFI" },
  { value: "4", label: "Countries worked in", mono: "GEO" },
];

export const ROLES: Role[] = [
  {
    company: "ALEC Holdings (via Steadfast)",
    title: "Senior BIM Modeler",
    location: "Abu Dhabi, UAE",
    period: "Aug 2025 — Present",
    points: [
      "LOD 400–500 architectural and structural models and shop drawings from IFC inputs.",
      "Multidisciplinary coordination in Revizto: clash detection, issue tracking, cross-team review.",
      "Dynamo scripts for repetitive modelling tasks; shared and project parameters configured for AIM.",
      "BOQs, quantity takeoffs and RFI version control across ACC, Aconex and Morta.",
    ],
  },
  {
    company: "Arth Design Build Pvt. Ltd.",
    title: "BIM Engineer",
    location: "Hyderabad, India",
    period: "Aug 2022 — Aug 2025",
    points: [
      "Architectural and structural models to LOD 500, plus GFC drawings, schedules and parametric families.",
      "Led weekly coordination meetings — RFI response times down 40 percent through ACC issue tracking.",
      "4D construction sequences in Synchro 4D Pro; Enscape renders for design review.",
      "Ran cloud CDEs (ACC, BIM 360) for IFC, NWC and NWD coordination.",
    ],
  },
  {
    company: "The BIM Skills",
    title: "Junior BIM Engineer",
    location: "Bidar, India",
    period: "Jan 2021 — Jul 2022",
    points: [
      "3D models built to LOD requirements and project BIM protocols across building types.",
      "Created and managed central Revit models for collaborative workflows.",
      "Interference checks, warning reviews, schedule and quantity extraction.",
    ],
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    discipline: "Modelling",
    items: [
      "Architectural & structural BIM",
      "LOD 100–500",
      "Revit family creation",
      "Model QA/QC",
    ],
  },
  {
    discipline: "Coordination",
    items: [
      "Clash detection",
      "Multidisciplinary review",
      "Issue tracking",
      "Interference checking",
    ],
  },
  {
    discipline: "Schedule & cost",
    items: [
      "4D sequencing",
      "5D cost integration",
      "BOQ preparation",
      "Quantity takeoff",
    ],
  },
  {
    discipline: "Standards",
    items: ["ISO 19650", "BIM Execution Plans", "Asset Information Modelling"],
  },
  {
    discipline: "Automation",
    items: ["Dynamo", "pyRevit add-ins", "Power BI reporting"],
  },
];

export const SOFTWARE = [
  "Revit",
  "Navisworks",
  "AutoCAD",
  "Revizto",
  "Synchro 4D Pro",
  "InfraWorks",
  "ACC",
  "BIM 360",
  "Aconex",
  "Morta",
  "Dynamo",
  "Enscape",
  "Power BI",
];

export const PROJECTS: Project[] = [
  {
    code: "UAC1.1",
    name: "UAE-US AI Campus, Phase 1.1",
    type: "Data centre — 200MW, G+1+Roof",
    location: "Abu Dhabi, UAE",
    lod: "400–500",
    tools: ["Revit", "Revizto", "ACC"],
    summary:
      "Construction-ready models and shop drawings for the UAE's largest data centre, modelled from IFC drawings on a fast-track programme. Led task allocation and model QA/QC across the modelling team.",
    metrics: [
      { value: "200", label: "MW capacity" },
      { value: "500", label: "As-built LOD" },
    ],
  },
  {
    code: "ORL",
    name: "Kolshet — Forestville",
    type: "High-rise residential, 5 towers",
    location: "Thane West, Mumbai",
    lod: "300–400",
    tools: ["Revit", "BIM 360", "Navisworks"],
    summary:
      "Full architectural and structural BIM from scratch for five towers up to 60 storeys across ~18 acres, including landscaped podium. Baseline and planned-vs-actual 4D simulations in Synchro.",
    metrics: [
      { value: "60", label: "Storeys" },
      { value: "18", label: "Acres" },
    ],
  },
  {
    code: "M3M",
    name: "M3M Crown",
    type: "Luxury residential, multi-tower",
    location: "Sector 111, Gurugram",
    lod: "350",
    tools: ["Revit", "ACC", "Navisworks"],
    summary:
      "Architecture and structure for 14 high-rise towers across 16 acres — basements, non-tower areas, typical, refuge and terrace levels for 3 to 4.5 BHK layouts, coordinated entirely through ACC.",
    metrics: [
      { value: "14", label: "Towers" },
      { value: "16", label: "Acres" },
    ],
  },
  {
    code: "J102",
    name: "Hong Kah Metro Station",
    type: "Twin metro stations & viaduct",
    location: "Singapore",
    lod: "300–350",
    tools: ["Revit", "Navisworks"],
    summary:
      "Model development, builders' work drawings, tile layouts and architectural/structural GA drawings, with RFI coordination to keep design clarity through construction.",
    metrics: [
      { value: "2", label: "Stations" },
      { value: "GA", label: "Drawing set" },
    ],
  },
  {
    code: "CRS",
    name: "Rustomjee Crescent",
    type: "Luxury residential, 18 storeys",
    location: "Bandra West, Mumbai",
    lod: "350",
    tools: ["Revit", "BIM 360", "Navisworks"],
    summary:
      "Single point of contact for BIM delivery: models, GFC drawings, landscape and facade, plus piles and rock anchoring modelled with site context. Interdisciplinary clash resolution cut RFIs by 30 percent.",
    metrics: [
      { value: "30%", label: "Fewer RFIs" },
      { value: "SPOC", label: "Delivery role" },
    ],
  },
  {
    code: "SKY",
    name: "120 Sky Height",
    type: "Luxury residential, 2 towers — 29 storeys",
    location: "Lokhandwala, Andheri West, Mumbai",
    lod: "100–350",
    tools: ["Revit", "BIM 360", "Navisworks"],
    summary:
      "Full architectural and structural BIM from concept for two 29-storey towers, modelling ground, podium, typical, refuge and penthouse floors — including 4 BHK apartments and penthouses — as one federated model. Ran BIM 360 as the CDE and led clash detection across architecture, structure and MEP.",
    metrics: [
      { value: "29", label: "Storeys" },
      { value: "2", label: "Towers" },
    ],
  },
  {
    code: "LMQ",
    name: "Lodha Marq",
    type: "High-rise residential, sale & rehab towers",
    location: "Mumbai",
    lod: "350",
    tools: ["Revit", "BIM 360", "Navisworks"],
    summary:
      "Full structural BIM from scratch for the 35-storey Sale and 30-storey Rehab towers, covering ground, service, typical, refuge and penthouse floors as a federated Revit model. Managed BIM 360 submissions and ran MEP clash coordination across both towers.",
    metrics: [
      { value: "35+30", label: "Storeys" },
      { value: "350", label: "LOD" },
    ],
  },
];

export const SEQUENCING_STEPS = [
  "Revit model",
  "WBS",
  "Synchro 4D Pro",
  "Baseline programme",
  "4D simulation",
  "Planned vs actual",
];
