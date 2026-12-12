/**
 * Everything on the home page that is not a project lives here.
 * Facts come from the resume and portfolio deck; see CONTENT-TODO.md
 * for the items still waiting on Imran's confirmation.
 */

export const SITE = {
  name: "Mohammed Imran Khan",
  shortName: "M. Imran Khan",
  monogram: "IK",
  role: "BIM & VDC Engineer",
  base: "Abu Dhabi, UAE",
  positioning: "Where design meets construction, I turn intent into buildable reality.",
  subline:
    "BIM & VDC Engineer delivering clash-free, construction-ready models for data centres, high-rise and metro projects.",
  summary: [
    "5+ years of experience delivering LOD 100-500 architectural and structural models across data center, high-rise residential, metro rail, and infrastructure projects in the UAE, Saudi Arabia, India, and Singapore.",
  ],
  languages: ["English", "Hindi", "Urdu"],
  visa: "UAE employment visa, transferable",
  education: "B.E. Civil Engineering",
  email: "mdimrankhan7411@gmail.com",
  linkedin: "https://www.linkedin.com/in/mdimran-khan",
  cv: "/cv.pdf",
};

export interface Metric {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note: string;
}

/** Five headline numbers (§1). Counted up once when in view. */
export const METRICS: Metric[] = [
  { value: 5, suffix: "+", label: "Years", note: "BIM and VDC delivery" },
  { value: 500, prefix: "100–", label: "LOD", note: "Concept to as-built" },
  { value: 40, suffix: "%", label: "Faster RFIs", note: "Achieved in RFI resolution" },
  { value: 4, label: "Countries", note: "UAE, India, Singapore, Saudi Arabia" },
  { value: 60, label: "Storeys", note: "Tallest towers modelled (Kolshet)" },
];

export interface ProcessStep {
  id: string;
  title: string;
  body: string;
  tools: string[];
}

export const PROCESS: ProcessStep[] = [
  {
    id: "design",
    title: "Design",
    body: "Read the drawing set and the BIM execution plan first. Grids, levels, LOD targets and naming are fixed before a single element is modelled.",
    tools: ["AutoCAD", "IFC / GFC sets", "BEP"],
  },
  {
    id: "model",
    title: "Model",
    body: "Developed architectural and structural models from LOD 100 to LOD 500, building parametric families and automating repetitive tasks.",
    tools: ["Revit", "AutoCAD", "Dynamo", "pyRevit", "Naviate"],
  },
  {
    id: "coordinate",
    title: "Coordinate",
    body: "Federate every discipline, run clash detection, and track each issue to closure in weekly coordination meetings — on screen, not on site.",
    tools: ["Navisworks", "Revizto", "ACC / BIM 360"],
  },
  {
    id: "sequence",
    title: "Sequence",
    body: "Link the model to the programme. 4D simulations show the build order, then planned against actual so slippage is visible early.",
    tools: ["Synchro 4D Pro", "Enscape"],
  },
  {
    id: "deliver",
    title: "Deliver",
    body: "GFC drawings, shop drawings, schedules and BOQs issued from the model, with version control through the project CDE.",
    tools: ["ACC", "Aconex", "Morta", "Power BI"],
  },
];

export interface Role {
  level: string;
  period: string;
  org: string;
  title: string;
  location: string;
  points: string[];
}

/** Journey, top floor first (§4). */
export const JOURNEY: Role[] = [
  {
    level: "L05",
    period: "2026 — now",
    org: "Parsons Corporation",
    title: "BIM Specialist",
    location: "Dubai, UAE",
    points: [
      "BIM delivery on DEWA projects, part of Parsons' portfolio of Dubai government infrastructure, from metro to public buildings and utilities.",
      "Multidisciplinary model coordination and clash management to the client's BIM standards and information requirements.",
      "Model QA/QC, drawing production and model-based documentation issued through the project CDE.",
    ],
  },
  {
    level: "L04",
    period: "2025 — 2026",
    org: "ALEC Holdings (via Steadfast)",
    title: "Senior BIM Modeler",
    location: "Abu Dhabi, UAE",
    points: [
      "LOD 400–500 architectural and structural models and shop drawings from IFC inputs.",
      "Multidisciplinary coordination in Revizto: clash detection, issue tracking, cross-team review.",
      "Dynamo automation; shared and project parameters for AIM; BOQs and RFIs across ACC, Aconex and Morta.",
    ],
  },
  {
    level: "L03",
    period: "2022 — 2025",
    org: "Arth Design Build",
    title: "BIM Engineer",
    location: "Hyderabad, India",
    points: [
      "Architectural and structural models to LOD 500, GFC drawings, schedules and parametric families.",
      "Led weekly coordination meetings — RFI response time down 40 percent through ACC issue tracking.",
      "4D sequences in Synchro 4D Pro; Enscape renders and VR for design review.",
    ],
  },
  {
    level: "L02",
    period: "2021 — 2022",
    org: "The BIM Skills",
    title: "Junior BIM Engineer",
    location: "Bidar, India",
    points: [
      "Models built to LOD requirements and project BIM protocols.",
      "Central Revit models for collaborative work; interference checks and quantity extraction.",
    ],
  },
  {
    level: "L01",
    period: "",
    org: "Guru Nanak Dev Engineering College",
    title: "B.E. Civil Engineering",
    location: "Bidar, India",
    points: ["The foundation: structural analysis, construction planning and drawing."],
  },
];

export const DYNAMO_SCRIPTS = [
  {
    title: "Structural framing types",
    body: "Reads beam sizes from a schedule and assigns the matching framing type to every member, so a structural set can be re-typed in minutes rather than by hand.",
    nodes: ["Select framing", "Read schedule", "Match size", "Set type"],
  },
  {
    title: "Column centre coordinates",
    body: "Extracts the centre point of every column with grid reference and level, and writes the coordinates out for setting-out and survey checks.",
    nodes: ["All columns", "Location point", "Grid + level", "Export"],
  },
];

export interface RevitFamily {
  name: string;
  category: string;
  /** Parameter names only — the values live in the family. */
  parameters: string[];
  shape: "window" | "door" | "footing" | "anchor";
}

export const REVIT_FAMILIES: RevitFamily[] = [
  {
    name: "Sliding window",
    category: "Windows",
    parameters: ["Width", "Height", "Sill height", "Panel count", "Frame depth", "Glazing material"],
    shape: "window",
  },
  {
    name: "Louvre door",
    category: "Doors",
    parameters: ["Width", "Height", "Louvre spacing", "Louvre angle", "Frame material"],
    shape: "door",
  },
  {
    name: "Trapezoidal footing",
    category: "Structural foundations",
    parameters: ["Base length", "Base width", "Top length", "Top width", "Depth", "Concrete grade"],
    shape: "footing",
  },
  {
    name: "Anchor",
    category: "Structural connections",
    parameters: ["Diameter", "Embedment length", "Projection", "Grout depth"],
    shape: "anchor",
  },
];

export const SOFTWARE_GROUPS: { group: string; items: string[] }[] = [
  { group: "Authoring", items: ["Revit", "AutoCAD", "Naviate", "InfraWorks"] },
  { group: "Coordination", items: ["Navisworks", "Revizto"] },
  { group: "CDE", items: ["ACC", "BIM 360", "Aconex", "Morta"] },
  { group: "4D + visualisation", items: ["Synchro 4D Pro", "Enscape"] },
  { group: "Automation + data", items: ["Dynamo", "pyRevit", "Power BI"] },
  { group: "Standards", items: ["ISO 19650", "BEP", "AIM"] },
];

/**
 * Self-hosted media for the 4D + VR section (F-07, F-11). Put files in
 * public/media and list them here; nothing renders until an entry exists.
 */
export const MEDIA: {
  videos: { title: string; src: string; poster?: string; captions?: string }[];
  panoramas: { title: string; src: string }[];
} = {
  videos: [],
  panoramas: [],
};

/** Home sections, in scroll order. `act` is the film act it belongs to. */
export const SECTIONS = [
  { id: "top", label: "Hero", level: "L00", act: 1 },
  { id: "about", label: "About", level: "L01", act: 1 },
  { id: "process", label: "Process", level: "L02", act: 2 },
  { id: "projects", label: "Projects", level: "L03", act: 3 },
  // Toolkit is hidden for now (see pages/Home.tsx). When it comes back, restore
  // this line and move the levels after it up by one (also the section numbers
  // in Media, Journey and Contact, and "L00 → L06" in Hero).
  // { id: "toolkit", label: "Toolkit", level: "L04", act: 3 },
  { id: "media", label: "4D · 5D", level: "L04", act: 4 },
  { id: "journey", label: "Journey", level: "L05", act: 4 },
  { id: "contact", label: "Contact", level: "L06", act: 5 },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
