import type { Project } from "../types";

const project: Project = {
  slug: "hong-kah-metro",
  order: 8,
  title: "Hong Kah Metro J102",
  location: "Singapore",
  country: "Singapore",
  sector: "metro",
  role: "BIM Modeler — architecture & structure",
  lod: "300–350",
  tools: ["Revit", "Navisworks"],
  disciplines: ["Architecture", "Structure"],
  summary:
    "Twin metro stations: model development, builders' work, tile layouts, GA drawings and RFIs.",
  challenge:
    "Two metro stations on the J102 contract, where architectural finishes, structure and services openings all have to agree to the millimetre. Builders' work — the openings and sleeves that let services pass through structure — is where station drawings most often conflict.",
  contribution:
    "Developed the station models and produced builders' work drawings, tile layout drawings and architectural and structural general arrangement drawings. Raised and coordinated RFIs with the design team so that open questions were closed in the model rather than left to site interpretation.",
  outcome:
    "A coordinated drawing set — GA, builders' work and tile layouts — issued from the station models, with RFIs used to keep design intent clear through construction. Project imagery is not yet approved for publication; the cover is an illustrative image only.",
  stats: [
    { value: "2", label: "Stations" },
    { value: "GA", label: "Drawing set" },
  ],
  cover: { src: "s1", illustrative: true },
  schematic: { towers: 0, levels: 2 },
  gallery: [
    {
      src: "s1",
      caption: "Illustrative image — elevated metro station. Not project imagery.",
      kind: "render",
      illustrative: true,
      width: 1600,
      height: 893,
    },
  ],
  confidential: false,
};

export default project;
