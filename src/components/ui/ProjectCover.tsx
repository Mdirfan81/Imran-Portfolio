import type { Project } from "../../content";
import Picture from "./Picture";

const W = 400;
const H = 250;
const GROUND = 214;
const CYAN = "#38BDF8";
const AMBER = "#F59E0B";

function Towers({ towers, levels }: { towers: number; levels: number }) {
  const n = Math.max(1, Math.min(4, towers));
  const maxH = 170;
  const floorH = Math.max(2.6, Math.min(12, maxH / levels));
  const tw = n === 1 ? 70 : 54;
  const gap = 26;
  const total = n * tw + (n - 1) * gap;
  const x0 = W * 0.62 - total / 2;
  return (
    <g>
      {Array.from({ length: n }, (_, t) => {
        const lv = Math.round(levels * (1 - t * 0.12));
        const h = lv * floorH;
        const x = x0 + t * (tw + gap);
        const top = GROUND - h;
        return (
          <g key={t}>
            <rect x={x} y={top} width={tw} height={h} fill="rgb(56 189 248 / 0.06)" stroke={CYAN} strokeWidth="1" />
            {Array.from({ length: lv - 1 }, (_, f) => (
              <line
                key={f}
                x1={x}
                x2={x + tw}
                y1={GROUND - (f + 1) * floorH}
                y2={GROUND - (f + 1) * floorH}
                stroke={CYAN}
                strokeOpacity="0.35"
                strokeWidth="0.6"
              />
            ))}
            <line x1={x + tw * 0.45} x2={x + tw * 0.45} y1={top} y2={GROUND} stroke={AMBER} strokeWidth="1.2" />
            <line x1={x + tw * 0.6} x2={x + tw * 0.6} y1={top} y2={GROUND} stroke={AMBER} strokeWidth="1.2" />
          </g>
        );
      })}
      <g stroke="#8FA3BF" strokeWidth="0.8">
        <line x1={x0 - 22} x2={x0 - 22} y1={GROUND} y2={GROUND - levels * floorH} />
        <line x1={x0 - 27} x2={x0 - 17} y1={GROUND - levels * floorH} y2={GROUND - levels * floorH} />
      </g>
      <text x={x0 - 30} y={GROUND - (levels * floorH) / 2} fill="#8FA3BF" fontSize="9" fontFamily="JetBrains Mono, monospace" textAnchor="end">
        {`G+${levels - 1}`}
      </text>
    </g>
  );
}

function DataCentre() {
  return (
    <g>
      <rect x="70" y="150" width="290" height="64" fill="rgb(56 189 248 / 0.06)" stroke={CYAN} />
      <line x1="70" x2="360" y1="182" y2="182" stroke={CYAN} strokeOpacity="0.4" strokeWidth="0.6" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <rect x={82 + i * 30} y="136" width="20" height="14" fill="none" stroke={AMBER} strokeWidth="1" />
          <circle cx={92 + i * 30} cy="143" r="4" fill="none" stroke={AMBER} strokeWidth="0.8" />
        </g>
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={70 + i * 29} x2={70 + i * 29} y1="150" y2="214" stroke={AMBER} strokeOpacity="0.6" strokeWidth="0.8" />
      ))}
    </g>
  );
}

function Metro() {
  return (
    <g>
      <path d="M20 150 Q200 128 390 150" fill="none" stroke={CYAN} strokeWidth="1.2" />
      <path d="M20 160 Q200 138 390 160" fill="none" stroke={CYAN} strokeWidth="1.2" />
      {[50, 110, 290, 350].map((x) => (
        <line key={x} x1={x} x2={x} y1={154 - (x > 200 ? (390 - x) : x - 20) * 0.06} y2={GROUND} stroke={AMBER} strokeWidth="2" />
      ))}
      <path d="M140 140 Q200 92 260 140" fill="rgb(56 189 248 / 0.08)" stroke={CYAN} />
      <rect x="150" y="140" width="100" height="14" fill="none" stroke={AMBER} />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={158 + i * 17} x2={158 + i * 17} y1="114" y2="140" stroke={CYAN} strokeOpacity="0.4" strokeWidth="0.6" />
      ))}
    </g>
  );
}

function Villas({ levels }: { levels: number }) {
  const lv = Math.max(2, Math.min(4, levels));
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const x = 90 + i * 95;
        const w = 70;
        const fh = 20;
        return (
          <g key={i}>
            {Array.from({ length: lv }, (_, f) => (
              <rect
                key={f}
                x={x + (f % 2) * 8}
                y={GROUND - (f + 1) * fh}
                width={w - (f % 2) * 8}
                height={fh}
                fill="rgb(56 189 248 / 0.06)"
                stroke={CYAN}
                strokeWidth="0.9"
              />
            ))}
            <line x1={x + 12} x2={x + 12} y1={GROUND - lv * fh} y2={GROUND} stroke={AMBER} />
            <line x1={x + w - 12} x2={x + w - 12} y1={GROUND - lv * fh} y2={GROUND} stroke={AMBER} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Card / header cover. Uses an approved or illustrative image when the
 * project has one; otherwise draws a schematic from the project's numbers,
 * clearly labelled so it is never mistaken for project imagery.
 */
function ProjectCover({ project, priority = false, large = false }: { project: Project; priority?: boolean; large?: boolean }) {
  if (project.cover?.vector) {
    const { src, illustrative, vector } = project.cover;
    return (
      <figure className="blueprint-grid relative h-full w-full bg-ink">
        <img
          src={src}
          alt={illustrative ? `Illustrative BIM model view of ${project.title}` : `BIM model view of ${project.title}`}
          width={vector.width}
          height={vector.height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="h-full w-full object-contain p-3"
        />
        {illustrative ? (
          <figcaption className="label absolute bottom-2 left-2 rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">
            Illustrative image
          </figcaption>
        ) : null}
      </figure>
    );
  }

  if (project.cover) {
    return (
      <figure className="relative h-full w-full">
        <Picture
          name={project.cover.src}
          alt={project.cover.illustrative ? `Illustrative image for ${project.title}` : project.title}
          sizes={[1600, 800]}
          width={1600}
          height={893}
          priority={priority}
          sizesAttr={large ? "100vw" : "(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"}
          className="block h-full w-full"
          imgClassName="h-full w-full object-cover"
        />
        {project.cover.illustrative ? (
          <figcaption className="label absolute bottom-2 left-2 rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">
            Illustrative image
          </figcaption>
        ) : null}
      </figure>
    );
  }

  const { towers, levels } = project.schematic;
  return (
    <figure className="relative h-full w-full bg-ink">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`Schematic elevation for ${project.title}`}
      >
        <defs>
          <pattern id={`g-${project.slug}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" fill="none" stroke="#38BDF8" strokeOpacity="0.08" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill={`url(#g-${project.slug})`} />
        <line x1="10" x2={W - 10} y1={GROUND} y2={GROUND} stroke="#2A3B57" />
        {project.sector === "data-centre" ? (
          <DataCentre />
        ) : project.sector === "metro" ? (
          <Metro />
        ) : project.sector === "villas" && towers > 1 ? (
          <Villas levels={levels} />
        ) : (
          <Towers towers={towers} levels={levels} />
        )}
      </svg>
      <figcaption className="label absolute bottom-2 left-2 rounded bg-ink/80 px-2 py-1 text-xs md:text-[0.6875rem] text-steel">
        Schematic{project.confidential ? " · confidential" : ""}
      </figcaption>
    </figure>
  );
}

export default ProjectCover;
