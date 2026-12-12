import type { Project } from "../types";

const project: Project = {
  slug: "shura-island",
  order: 9,
  title: "Red Sea — Shura Island",
  location: "Red Sea",
  country: "Saudi Arabia",
  sector: "villas",
  role: "BIM Modeler — model updates & coordination",
  lod: "300–350",
  tools: ["Revit", "Navisworks"],
  disciplines: ["Architecture", "Structure"],
  summary: "G+3 villas: model updates and clash coordination.",
  challenge:
    "A set of ground-plus-three villas on Shura Island, where design revisions kept arriving while coordination was under way. Each revision had to be reflected in the model quickly without reopening clashes that had already been closed.",
  contribution:
    "Updated the villa models as design revisions were issued and ran clash coordination between disciplines in Navisworks, checking that each revision did not reintroduce resolved clashes and reporting new ones back to the design team.",
  outcome:
    "Villa models kept current with the design through each revision, with clashes tracked and closed rather than rediscovered. Project imagery is not yet approved for publication; the cover is an illustrative image only.",
  stats: [
    { value: "G+3", label: "Villas" },
    { value: "KSA", label: "Location" },
  ],
  cover: { src: "s2", illustrative: true },
  schematic: { towers: 3, levels: 4 },
  gallery: [
    {
      src: "s2",
      caption: "Illustrative image — coastal villa cluster. Not project imagery.",
      kind: "render",
      illustrative: true,
      width: 1600,
      height: 893,
    },
  ],
  confidential: false,
};

export default project;
