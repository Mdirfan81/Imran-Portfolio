import type { GalleryItem, Project } from "./types";

/** Every file in ./projects is picked up automatically — no registry to edit. */
const modules = import.meta.glob<{ default: Project }>("./projects/*.ts", {
  eager: true,
});

export const PROJECTS: Project[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order);

export function getProject(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function neighbours(slug: string): { prev: Project; next: Project } {
  const i = PROJECTS.findIndex((p) => p.slug === slug);
  const n = PROJECTS.length;
  return { prev: PROJECTS[(i - 1 + n) % n], next: PROJECTS[(i + 1) % n] };
}

/** The cover as a one-item lightbox gallery, for "click to enlarge". */
export function coverItem(project: Project): GalleryItem | null {
  const c = project.cover;
  if (!c) return null;
  return c.vector
    ? {
        src: c.src,
        url: c.src,
        caption: `${project.title} — BIM model view`,
        kind: "model",
        illustrative: c.illustrative,
        width: c.vector.width,
        height: c.vector.height,
      }
    : { src: c.src, caption: project.title, kind: "render", illustrative: c.illustrative, width: 1600, height: 893 };
}

export * from "./types";
