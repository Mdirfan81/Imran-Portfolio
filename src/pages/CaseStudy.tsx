import { lazy, Suspense, useMemo, useState } from "react";
import { coverItem, getProject, neighbours, SECTOR_LABEL, type Project } from "../content";
import { SITE } from "../data/site";
import { hasWebGL, useHead, useInViewOnce } from "../lib/hooks";
import { backTo, Link, navigate } from "../lib/router";
import ClashMatrix from "../components/ui/ClashMatrix";
import ErrorBoundary from "../components/ui/ErrorBoundary";
import Lightbox from "../components/ui/Lightbox";
import ProjectCover from "../components/ui/ProjectCover";
import { Reveal } from "../components/ui/Reveal";
import ViewerModal from "../components/ui/ViewerModal";
import NotFound from "./NotFound";

const ModelViewer = lazy(() => import("../components/three/ModelViewer"));
const BuildingViewer = lazy(() => import("../components/three/building/BuildingViewer"));

/**
 * BIM building model: starts (fly-in, floors rising) when scrolled into view.
 * The wheel keeps scrolling the page here; Expand opens the full viewer.
 */
function BuildingModelSection({ project, id }: { project: Project; id: string }) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.3);
  const [full, setFull] = useState(false);
  // The check itself blocks the page for a moment, so not before it's needed.
  const webgl = useMemo(() => !seen || hasWebGL(), [seen]);
  const still = <ProjectCover project={project} />;

  return (
    <section aria-labelledby="model-title" className="mt-16">
      <h2 id="model-title" className="label text-blueprint">
        3D model
      </h2>
      <div ref={ref} className="card mt-4 aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:aspect-[24/11]">
        {seen && webgl && !full ? (
          <ErrorBoundary fallback={still}>
            <Suspense fallback={still}>
              <BuildingViewer id={id} mode="embedded" title={project.title} fallback={still} onExpand={() => setFull(true)} />
            </Suspense>
          </ErrorBoundary>
        ) : webgl ? (
          still
        ) : (
          <div className="relative h-full">
            {still}
            <p className="label absolute inset-x-0 bottom-0 bg-ink/85 p-3 text-center text-steel">
              3D needs WebGL, which this browser doesn't offer
            </p>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm text-steel">
        Drag to rotate, right-drag to pan, and use the toolbar for preset views and the context, podium and pile layers.
        Expand for full screen with scroll zoom. The massing is rebuilt from the BIM model view, not the delivered Revit file.
      </p>
      {full ? (
        <ViewerModal title={project.title} onClose={() => setFull(false)}>
          <ErrorBoundary fallback={still}>
            <Suspense fallback={still}>
              <BuildingViewer id={id} mode="full" title={project.title} fallback={still} />
            </Suspense>
          </ErrorBoundary>
        </ViewerModal>
      ) : null}
    </section>
  );
}

/** Header set out like a drawing title block (§4). */
function TitleBlock({ project, sheet }: { project: Project; sheet: string }) {
  const cells: [string, string][] = [
    ["Location", `${project.location}${project.country !== project.location ? `, ${project.country}` : ""}`],
    ["Sector", SECTOR_LABEL[project.sector]],
    ["Role", project.role],
    ["LOD", project.lod],
    ["Tools", project.tools.join(", ")],
  ];
  return (
    <div className="overflow-hidden rounded-[12px] border border-gridline bg-surface/95">
      <div className="flex items-stretch border-b border-gridline">
        <div className="flex-1 p-4 md:p-5">
          <p className="label text-xs md:text-[0.6875rem] text-steel">Project</p>
          <h1 className="mt-1 text-3xl leading-tight font-semibold sm:text-5xl">{project.title}</h1>
        </div>
        <div className="flex w-24 shrink-0 flex-col justify-between border-l border-gridline p-4 md:w-32">
          <p className="label text-xs md:text-[0.6875rem] text-steel">Sheet</p>
          <p className="font-mono text-lg text-amber">{sheet}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {cells.map(([k, v]) => (
          <div key={k} className="border-gridline p-4 not-last:border-b md:border-r lg:border-b-0">
            <dt className="label text-xs md:text-[0.6875rem] text-steel">{k}</dt>
            <dd className="mt-1 text-sm text-cloud">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function CaseStudyBody({ project }: { project: Project }) {
  const { prev, next } = neighbours(project.slug);
  const [viewer, setViewer] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const enlarge = project.confidential ? null : coverItem(project);
  const sheet = `CS-${String(project.order).padStart(2, "0")}`;
  const model = project.confidential ? undefined : project.model;
  const webgl = useMemo(() => Boolean(model) && model?.kind !== "building" && hasWebGL(), [model]);
  const gallery = project.confidential ? [] : project.gallery;

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: project.title,
      about: `${SECTOR_LABEL[project.sector]} — ${project.location}, ${project.country}`,
      description: project.summary,
      creator: { "@type": "Person", name: SITE.name, jobTitle: SITE.role },
      keywords: [...project.tools, `LOD ${project.lod}`].join(", "),
    }),
    [project],
  );

  useHead(`${project.title} — ${SITE.name}, ${SITE.role}`, `${project.summary} ${project.role}, LOD ${project.lod}.`, jsonLd);

  return (
    <main id="main" className="blueprint-grid relative min-h-screen pt-[calc(var(--nav-h)+1.5rem)] pb-16">
      <div className="page">
        {/* Back to the card you came from, not the top of the grid. */}
        <a
          href={`/#p-${project.slug}`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            backTo("/", `/#p-${project.slug}`);
          }}
          className="label inline-flex items-center gap-2 text-steel hover:text-cloud"
        >
          ← All projects
        </a>

        <div className="mt-6 aspect-[21/9] overflow-hidden rounded-[12px] border border-gridline md:aspect-[24/9]">
          <div className="h-full w-full" style={{ viewTransitionName: `cover-${project.slug}` }}>
            {enlarge ? (
              <button
                type="button"
                data-cursor="view"
                onClick={() => setCoverOpen(true)}
                className="group relative block h-full w-full cursor-zoom-in"
              >
                <ProjectCover project={project} priority large />
                <span className="label absolute right-2 bottom-2 rounded border border-blueprint/60 bg-ink/85 px-2 py-1 text-xs md:text-[0.6875rem] text-blueprint transition-colors group-hover:bg-blueprint group-hover:text-ink">
                  Click to enlarge
                </span>
              </button>
            ) : (
              <ProjectCover project={project} priority large />
            )}
          </div>
        </div>

        <div className="mt-6">
          <TitleBlock project={project} sheet={sheet} />
        </div>

        <Reveal as="div" className="mt-12 grid gap-6 md:grid-cols-3">
          {(
            [
              ["Challenge", project.challenge],
              ["What I did", project.contribution],
              ["Outcome", project.outcome],
            ] as const
          ).map(([title, body], i) => (
            <article key={title} className="card p-6">
              <p className="label text-blueprint">
                {String(i + 1).padStart(2, "0")} · {title}
              </p>
              <p className="mt-3 text-cloud/90">{body}</p>
            </article>
          ))}
        </Reveal>

        <dl className="mt-6 flex flex-wrap gap-px overflow-hidden rounded-[12px] border border-gridline bg-gridline">
          {project.stats.map((s) => (
            <div key={s.label} className="min-w-[140px] flex-1 bg-surface/95 p-5">
              <dt className="label text-steel">{s.label}</dt>
              <dd className="mt-1 font-display text-3xl font-semibold">{s.value}</dd>
            </div>
          ))}
          <div className="min-w-[200px] flex-[2] bg-surface/95 p-5">
            <dt className="label text-steel">Disciplines</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {project.disciplines.map((d) => (
                <span key={d} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 rounded-sm ${d === "Architecture" ? "bg-arch" : d === "Structure" ? "bg-str" : "bg-mep"}`}
                  />
                  {d}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        {project.confidential ? (
          <section aria-label="Confidential project" className="card mt-12 p-6">
            <p className="label text-amber">Confidential</p>
            <p className="measure mt-3 text-cloud/90">
              Models, drawings and renders for this project are withheld until the client approves publication. I'm happy
              to walk through the approach, the QA/QC process and the coordination workflow in an interview.
            </p>
            <a
              className="btn btn-secondary mt-5"
              href={`mailto:${SITE.email}?subject=${encodeURIComponent(`${project.title} — details`)}`}
            >
              Request details
            </a>
          </section>
        ) : null}

        {model?.kind === "building" ? (
          <BuildingModelSection project={project} id={model.id} />
        ) : model ? (
          <section aria-labelledby="model-title" className="mt-16">
            <h2 id="model-title" className="label text-blueprint">
              Model viewer
            </h2>
            <div className="mt-4">
              {viewer && webgl ? (
                <Suspense fallback={<div className="card grid aspect-[16/10] place-items-center text-steel">Loading model…</div>}>
                  <ModelViewer model={model} title={project.title} onClose={() => setViewer(false)} />
                </Suspense>
              ) : (
                <button
                  type="button"
                  data-cursor="view"
                  onClick={() => setViewer(true)}
                  disabled={!webgl}
                  className="card card-hover group relative block aspect-[16/10] w-full overflow-hidden text-left md:aspect-[24/9]"
                >
                  <ProjectCover project={{ ...project, cover: undefined }} />
                  <span className="absolute inset-0 grid place-items-center bg-ink/40">
                    <span className="btn btn-secondary bg-ink/80">
                      {webgl ? "Open 3D model" : "3D needs WebGL — not available in this browser"}
                    </span>
                  </span>
                </button>
              )}
            </div>
            <p className="mt-2 text-sm text-steel">
              Orbit, zoom, toggle Arch / Structure / MEP, explode the floors and cut a section.
              {model.kind === "parametric" ? " This is a representative massing built from the project's numbers." : ""}
            </p>
          </section>
        ) : null}

        {gallery.length ? (
          <section aria-labelledby="gallery-title" className="mt-16">
            <h2 id="gallery-title" className="label text-blueprint">
              Drawings &amp; images
            </h2>
            <ul className="mt-4 grid gap-6 sm:grid-cols-2">
              {gallery.map((g, i) => (
                <li key={g.src}>
                  <button
                    type="button"
                    data-cursor="view"
                    onClick={() => setLightbox(i)}
                    className={`group block w-full overflow-hidden text-left ${g.kind === "drawing" || g.kind === "table" ? "sheet-tile p-2" : "card"}`}
                  >
                    <picture>
                      <source type="image/avif" srcSet={`/media/${g.src}_800.avif`} />
                      <img
                        src={`/media/${g.src}_800.webp`}
                        alt={g.caption}
                        width={g.width}
                        height={g.height}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </picture>
                    <span className="label block px-3 py-2 text-xs md:text-[0.6875rem] text-steel">{g.caption}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {project.clashMatrix && !project.confidential ? (
          <section aria-labelledby="coord-title" className="card mt-16 p-6">
            <h2 id="coord-title" className="label mb-4 text-blueprint">
              Coordination
            </h2>
            <ClashMatrix matrix={project.clashMatrix} />
          </section>
        ) : null}

        <nav aria-label="More projects" className="mt-20 grid gap-4 border-t border-gridline pt-8 sm:grid-cols-3 sm:items-center">
          <Link to={`/projects/${prev.slug}`} className="group">
            <span className="label text-steel">← Previous</span>
            <span className="mt-1 block font-display text-lg group-hover:text-blueprint">{prev.title}</span>
          </Link>
          <div className="sm:text-center">
            <a
              className="btn btn-primary"
              href="/#contact"
              onClick={(e) => {
                e.preventDefault();
                navigate("/#contact");
              }}
            >
              Contact
            </a>
          </div>
          <Link to={`/projects/${next.slug}`} className="group sm:text-right">
            <span className="label text-steel">Next →</span>
            <span className="mt-1 block font-display text-lg group-hover:text-blueprint">{next.title}</span>
          </Link>
        </nav>
      </div>

      {lightbox !== null ? (
        <Lightbox items={gallery} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />
      ) : null}
      {coverOpen && enlarge ? (
        <Lightbox items={[enlarge]} index={0} onIndex={() => {}} onClose={() => setCoverOpen(false)} />
      ) : null}
    </main>
  );
}

/** /projects/[slug] — one template for every project (F-04). */
function CaseStudy({ slug }: { slug: string }) {
  const project = getProject(slug);
  if (!project) return <NotFound />;
  // Keyed so state (viewer, lightbox) resets between projects.
  return <CaseStudyBody key={project.slug} project={project} />;
}

export default CaseStudy;
