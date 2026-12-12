import type { Project } from "../types";

const project: Project = {
  slug: "rustomjee-crescent",
  order: 6,
  title: "Rustomjee Crescent",
  location: "Bandra West, Mumbai",
  country: "India",
  sector: "high-rise",
  role: "BIM single point of contact",
  lod: "350",
  tools: ["Revit", "BIM 360", "Navisworks"],
  disciplines: ["Architecture", "Structure"],
  summary:
    "Luxury residential: federated model, piles and rock anchoring, foundation GFC.",
  challenge:
    "A luxury residential building on a tight urban site in Bandra, where the foundations — piles and rock anchors — had to be designed around the existing site context. Landscape, facade and structure all met at ground level, and the client wanted one person accountable for BIM delivery.",
  contribution:
    "Acted as the single point of contact for BIM delivery. Built the federated model including landscape and facade, and modelled the piles and rock anchoring within the site context. Produced the foundation GFC drawings from the model and led interdisciplinary clash resolution across the design team.",
  outcome:
    "Foundation drawings issued for construction from a model that showed piles and anchors in their real site context. Interdisciplinary clash resolution reduced RFIs by 30 percent, and the client had one accountable contact for every model and drawing question.",
  stats: [
    { value: "30%", label: "Fewer RFIs" },
    { value: "SPOC", label: "Role" },
  ],
  cover: { src: "c-rustomjee-crescent", illustrative: true },
  schematic: { towers: 1, levels: 18 },
  gallery: [],
  confidential: false,
};

export default project;
