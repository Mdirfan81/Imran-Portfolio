import { lazy, Suspense, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { coverItem, PROJECTS, SECTOR_LABEL, type Project, type Sector } from "../../content";
import { Link, navigate } from "../../lib/router";
import { hasWebGL, useIsDesktop, useReducedMotion } from "../../lib/hooks";
import { useUI } from "../../store/ui";
import CvLink from "../ui/CvLink";
import ErrorBoundary from "../ui/ErrorBoundary";
import Lightbox from "../ui/Lightbox";
import ProjectCover from "../ui/ProjectCover";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";
import ViewerModal from "../ui/ViewerModal";

const BuildingViewer = lazy(() => import("../three/building/BuildingViewer"));

const FILTERS: (Sector | "all")[] = ["all", "data-centre", "high-rise", "metro", "villas"];

const CubeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.1">
    <path d="M6 1 10.5 3.5v5L6 11 1.5 8.5v-5Z M6 6 10.5 3.5 M6 6 1.5 3.5 M6 6v5" strokeLinejoin="round" />
  </svg>
);

const ExpandIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const chip =
  "label flex items-center gap-1.5 min-h-9 px-2.5 py-1 md:min-h-6 md:px-2 text-xs md:text-[0.6875rem] transition-colors aria-pressed:bg-blueprint aria-pressed:text-ink";

function ProjectCard({ project, tilt }: { project: Project; tilt: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const building = project.model?.kind === "building" && !project.confidential ? project.model : null;
  // Assumed until someone asks for 3D: the check blocks the page for a moment.
  const [webgl, setWebgl] = useState(true);
  const [view, setView] = useState<"2d" | "3d">("2d");
  const [expanded, setExpanded] = useState<"2d" | "3d" | null>(null);
  const enlarge = building ? coverItem(project) : null;
  const live = building && webgl && view === "3d" && expanded !== "3d";

  // 3D tilt up to 6°, transform only (§8). Off while the 3D preview takes the pointer.
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    // Portal overlays bubble React events here too, so skip while one is open.
    if (!tilt || view === "3d" || expanded || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    if (ref.current) ref.current.style.transform = "";
  };
  const show = (v: "2d" | "3d") => {
    onLeave();
    if (v === "3d" && !hasWebGL()) {
      setWebgl(false);
      return;
    }
    setView(v);
  };

  return (
    <div
      ref={ref}
      id={`p-${project.slug}`}
      data-scroll-center
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="card card-hover group relative flex h-full flex-col overflow-hidden pointer-fine:will-change-transform"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-t-[11px] border-b border-gridline">
        <div
          className="h-full w-full transition-transform duration-300 ease-[var(--ease-out-3)] group-hover:scale-[1.04]"
          style={{ viewTransitionName: `cover-${project.slug}` }}
        >
          <ProjectCover project={project} />
        </div>

        {/* Live preview sits above the card link so it can take drags. */}
        {live ? (
          <div className="absolute inset-0 z-[2]">
            <ErrorBoundary fallback={null}>
              <Suspense fallback={null}>
                <BuildingViewer id={building.id} mode="preview" title={project.title} />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : null}

        {building ? (
          <>
            <div
              role="group"
              aria-label={`${project.title} view`}
              className="absolute top-2.5 right-2.5 z-[3] flex overflow-hidden rounded-md border border-blueprint/60 bg-ink/85 text-blueprint backdrop-blur-sm"
            >
              <button type="button" aria-pressed={view === "2d"} onClick={() => show("2d")} className={chip}>
                2D
              </button>
              <button
                type="button"
                aria-pressed={view === "3d"}
                onClick={() => show("3d")}
                disabled={!webgl}
                title={webgl ? undefined : "3D needs WebGL, which this browser doesn't offer"}
                className={`${chip} border-l border-blueprint/40 disabled:opacity-50`}
              >
                <CubeIcon />
                3D model
              </button>
            </div>
            {view === "3d" || enlarge ? (
              <button
                type="button"
                onClick={() => setExpanded(view)}
                aria-label={view === "3d" ? `Open the ${project.title} 3D model full screen` : `Enlarge the ${project.title} image`}
                className="label absolute right-2.5 bottom-2.5 z-[3] flex min-h-9 items-center gap-1.5 rounded-md border border-blueprint/60 bg-ink/85 px-2.5 py-1 md:min-h-6 md:px-2 text-xs md:text-[0.6875rem] text-blueprint backdrop-blur-sm hover:bg-blueprint hover:text-ink"
              >
                <ExpandIcon />
                Expand
              </button>
            ) : null}
          </>
        ) : project.model && !project.confidential ? (
          <span className="label absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-md border border-blueprint/60 bg-ink/85 px-2 py-1 text-xs md:text-[0.6875rem] text-blueprint backdrop-blur-sm">
            <CubeIcon />
            3D model
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-semibold text-cloud group-hover:text-blueprint">
            {/* Stretched link: the whole card opens the case study. */}
            <Link
              to={`/projects/${project.slug}`}
              data-cursor="view"
              className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[12px] after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-blueprint"
            >
              {project.title}
            </Link>
          </h3>
          <span className="label shrink-0 rounded border border-gridline px-2 py-1 text-[0.6875rem] text-amber">LOD {project.lod}</span>
        </div>
        <p className="label mt-2 text-[0.6875rem] text-steel">
          {SECTOR_LABEL[project.sector]} · {project.location}
          {project.country !== project.location ? `, ${project.country}` : ""}
        </p>
        <p className="mt-3 text-sm text-cloud/80">{project.summary}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <dl className="flex gap-5">
            {project.stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-lg font-semibold text-cloud">
                  {s.value} <span className="label text-xs md:text-[0.6875rem] text-steel">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {expanded === "2d" && enlarge
        ? createPortal(
            <Lightbox items={[enlarge]} index={0} onIndex={() => {}} onClose={() => setExpanded(null)} />,
            document.body,
          )
        : null}
      {expanded === "3d" && building ? (
        <ViewerModal title={project.title} onClose={() => setExpanded(null)}>
          <ErrorBoundary fallback={<ProjectCover project={project} />}>
            <Suspense fallback={<ProjectCover project={project} />}>
              <BuildingViewer id={building.id} mode="full" title={project.title} fallback={<ProjectCover project={project} />} />
            </Suspense>
          </ErrorBoundary>
        </ViewerModal>
      ) : null}
    </div>
  );
}

/** Projects (F-03): all projects, filter by sector, each with its own URL. */
function Projects() {
  const [filter, setFilter] = useState<Sector | "all">("all");
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const quality = useUI((s) => s.quality);
  const tilt = desktop && !reduced && quality === "high";
  const list = filter === "all" ? PROJECTS : PROJECTS.filter((p) => p.sector === filter);

  return (
    <section id="projects" aria-labelledby="projects-title" className="scrim relative py-24 md:py-32">
      <div className="page">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-7">
            <Eyebrow index="03">Projects</Eyebrow>
            <SplitHeading
              id="projects-title"
              lines={["Nine projects,", "four countries, one method."]}
              className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl xl:text-6xl"
            />
          </div>
          <p className="measure col-span-12 self-end text-steel lg:col-span-5">
            Data centres, towers, metro stations and villas. Where a client hasn't approved imagery yet, the card shows a
            schematic or a labelled illustrative image instead.
          </p>
        </div>

        <div className="no-scrollbar mt-10 -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter by sector">
          {FILTERS.map((f) => {
            const count = f === "all" ? PROJECTS.length : PROJECTS.filter((p) => p.sector === f).length;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className="btn btn-ghost !min-h-[40px] shrink-0 !px-4 !py-2"
              >
                {f === "all" ? "All" : SECTOR_LABEL[f]}
                <span className="text-steel">{count}</span>
              </button>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite">
          Showing {list.length} projects
        </p>

        <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <Reveal as="li" key={p.slug} stagger={0}>
              <ProjectCard project={p} tilt={tilt} />
            </Reveal>
          ))}
        </ul>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <a
            className="btn btn-secondary"
            href="/#contact"
            onClick={(e) => {
              e.preventDefault();
              navigate("/#contact");
            }}
          >
            Discuss a project
          </a>
          <CvLink className="link text-sm" label="Download the CV" requestLabel="Request the CV" />
        </div>
      </div>
    </section>
  );
}

export default Projects;
