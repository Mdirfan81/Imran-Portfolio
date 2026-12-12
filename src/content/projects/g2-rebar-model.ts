import type { Project } from "../types";

const project: Project = {
  slug: "g2-rebar-model",
  order: 7,
  title: "G+2 Rebar Model",
  location: "Residential, structural",
  country: "India",
  sector: "villas",
  role: "BIM Engineer — rebar detailing",
  lod: "400",
  tools: ["Revit", "Naviate"],
  disciplines: ["Structure"],
  summary: "Rebar detailing for a G+2 residential frame with Naviate for Revit.",
  challenge:
    "A ground-plus-two residential structure where reinforcement had to be detailed in 3D rather than drawn in 2D sections. Bar placement at beam–column junctions is where 2D details most often fail on site, so the model needed to show every bar where it would actually sit.",
  contribution:
    "Detailed the reinforcement of the structural frame in Revit using Naviate's rebar tools — footings, columns, beams and slabs — and checked congestion at the junctions in 3D. Produced rebar views that the site team could read alongside the structural drawings.",
  outcome:
    "A reinforced structural model where bar layouts and junction congestion could be checked before steel fixing began. The 3D rebar views made the intent of each detail clear to the people fixing it, and the model doubles as a demonstration of LOD 400 structural detailing.",
  stats: [
    { value: "G+2", label: "Levels" },
    { value: "3D", label: "Rebar" },
  ],
  cover: { src: "c-g2-rebar-model", illustrative: true },
  schematic: { towers: 1, levels: 3 },
  gallery: [],
  confidential: false,
};

export default project;
