import { useState } from "react";
import { DYNAMO_SCRIPTS, REVIT_FAMILIES, SOFTWARE_GROUPS, type RevitFamily } from "../../data/site";
import { Link, navigate } from "../../lib/router";
import CvLink from "../ui/CvLink";
import Picture from "../ui/Picture";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";

const CYAN = "#38BDF8";
const AMBER = "#F59E0B";
const STEEL = "#8FA3BF";

/** Ref-level elevation for a family, drawn as SVG. */
function RefLevelView({ shape }: { shape: RevitFamily["shape"] }) {
  const lvl = (y: number, label: string) => (
    <g key={label}>
      <line x1="8" x2="232" y1={y} y2={y} stroke={STEEL} strokeDasharray="6 4" strokeWidth="0.8" />
      <circle cx="222" cy={y} r="3" fill="none" stroke={AMBER} />
      <text x="10" y={y - 4} fill={STEEL} fontSize="8" fontFamily="JetBrains Mono, monospace">
        {label}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" role="img" aria-label="Reference level elevation">
      {shape === "window" && (
        <>
          {lvl(124, "REF. LEVEL")}
          {lvl(92, "SILL")}
          {lvl(30, "HEAD")}
          <rect x="70" y="30" width="100" height="62" fill="none" stroke={CYAN} />
          <rect x="74" y="34" width="46" height="54" fill="rgb(56 189 248 / 0.1)" stroke={CYAN} strokeWidth="0.7" />
          <rect x="120" y="34" width="46" height="54" fill="rgb(56 189 248 / 0.1)" stroke={CYAN} strokeWidth="0.7" />
        </>
      )}
      {shape === "door" && (
        <>
          {lvl(130, "REF. LEVEL")}
          {lvl(26, "HEAD")}
          <rect x="88" y="26" width="64" height="104" fill="none" stroke={CYAN} />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="94" x2="146" y1={36 + i * 7} y2={40 + i * 7} stroke={CYAN} strokeWidth="0.8" />
          ))}
        </>
      )}
      {shape === "footing" && (
        <>
          {lvl(40, "TOP OF FOOTING")}
          {lvl(120, "FOUNDING LEVEL")}
          <path d="M60 120h120l-30-60h-60z" fill="rgb(245 158 11 / 0.12)" stroke={AMBER} />
          <rect x="104" y="40" width="32" height="20" fill="none" stroke={AMBER} />
        </>
      )}
      {shape === "anchor" && (
        <>
          {lvl(60, "T.O. CONCRETE")}
          <rect x="40" y="60" width="160" height="70" fill="rgb(143 163 191 / 0.08)" stroke={STEEL} strokeWidth="0.8" />
          <line x1="120" x2="120" y1="26" y2="118" stroke={AMBER} strokeWidth="3" />
          <rect x="108" y="52" width="24" height="6" fill="none" stroke={CYAN} />
          <path d="M112 118h16" stroke={AMBER} strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

/** Simple isometric 3D sketch of the family. */
function IsoView({ shape }: { shape: RevitFamily["shape"] }) {
  const s = { fill: "none", stroke: CYAN, strokeWidth: 1, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" role="img" aria-label="3D view">
      {shape === "window" && (
        <>
          <path d="M70 110V50l60-24v60z" {...s} />
          <path d="M80 104V54l20-8v50zM104 94V44l20-8v50z" {...s} strokeOpacity="0.6" />
          <path d="M70 110l12 6 60-24-12-6" {...s} stroke={AMBER} />
        </>
      )}
      {shape === "door" && (
        <>
          <path d="M90 126V40l44-18v86z" {...s} />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M96 ${52 + i * 7}l32 -13`} {...s} strokeOpacity="0.6" />
          ))}
          <path d="M134 108l14 7V30l-14-8" {...s} stroke={AMBER} />
        </>
      )}
      {shape === "footing" && (
        <>
          <path d="M50 100l70 30 70-30-70-30z" {...s} stroke={AMBER} />
          <path d="M50 100v10l70 30 70-30v-10M120 130v10" {...s} stroke={AMBER} />
          <path d="M90 82l30 13 30-13-30-13z" {...s} />
          <path d="M50 100 90 82M190 100l-40-18M120 130V95" {...s} strokeOpacity="0.6" />
        </>
      )}
      {shape === "anchor" && (
        <>
          <path d="M40 90l80 34 80-34-80-34z" {...s} stroke={STEEL} />
          <path d="M120 20v84" {...s} stroke={AMBER} strokeWidth="3" />
          <path d="M108 40l12 5 12-5-12-5z" {...s} />
        </>
      )}
    </svg>
  );
}

const FACES = ["Ref level", "Type", "3D view"] as const;

function FaceContent({ family, face }: { family: RevitFamily; face: number }) {
  if (face === 1)
    return (
      <div className="h-full p-1">
        <p className="label mb-2 text-[0.625rem] text-steel">Type properties · {family.category}</p>
        <table className="w-full text-left text-xs">
          <tbody>
            {family.parameters.map((p) => (
              <tr key={p} className="border-b border-gridline/70 last:border-0">
                <th scope="row" className="py-1.5 pr-2 font-normal text-cloud/85">
                  {p}
                </th>
                <td className="py-1.5 text-right font-mono text-[0.6875rem] text-blueprint">parametric</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return face === 0 ? <RefLevelView shape={family.shape} /> : <IsoView shape={family.shape} />;
}

/**
 * Family card that flips between ref level, type properties and 3D view.
 * Two physical faces; the hidden one is swapped to the next view before
 * each half-turn, so any number of views can share one flip.
 */
function FamilyCard({ family }: { family: RevitFamily }) {
  const [turns, setTurns] = useState(0);
  const [faces, setFaces] = useState<[number, number]>([0, 1]);
  const front = turns % 2 === 0;
  const current = front ? faces[0] : faces[1];

  const show = (target: number) => {
    if (target === current) return;
    // Put the target on the hidden side, then turn.
    setFaces((f) => (front ? [f[0], target] : [target, f[1]]));
    setTurns((t) => t + 1);
  };

  return (
    <div className="card flex flex-col p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-display text-base font-semibold">{family.name}</h4>
        <span className="label text-[0.625rem] text-steel">RFA</span>
      </div>
      <div className="flip mt-3 h-44">
        <div className="flip-inner h-full" style={{ transform: `rotateY(${turns * 180}deg)` }}>
          <div className="flip-face absolute inset-0 rounded-lg bg-ink/70 p-2" aria-hidden={!front}>
            <FaceContent family={family} face={faces[0]} />
          </div>
          <div
            className="flip-face absolute inset-0 rounded-lg bg-ink/70 p-2"
            style={{ transform: "rotateY(180deg)" }}
            aria-hidden={front}
          >
            <FaceContent family={family} face={faces[1]} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-1" role="group" aria-label={`${family.name} views`}>
        {FACES.map((f, i) => (
          <button
            key={f}
            type="button"
            aria-pressed={current === i}
            onClick={() => show(i)}
            className="btn btn-ghost !min-h-[32px] flex-1 !px-2 !py-1 !text-[0.625rem]"
          >
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}

function DynamoGraph({ nodes }: { nodes: string[] }) {
  return (
    <svg viewBox="0 0 320 90" className="h-auto w-full" role="img" aria-label={`Dynamo graph: ${nodes.join(" → ")}`}>
      {nodes.map((n, i) => {
        const x = 6 + i * 79;
        const y = i % 2 ? 40 : 14;
        return (
          <g key={n}>
            {i < nodes.length - 1 ? (
              <path
                d={`M${x + 66} ${y + 14} C ${x + 76} ${y + 14}, ${x + 72} ${(i + 1) % 2 ? 54 : 28}, ${x + 79} ${(i + 1) % 2 ? 54 : 28}`}
                fill="none"
                stroke={AMBER}
                strokeWidth="1.2"
              />
            ) : null}
            <rect x={x} y={y} width="66" height="28" rx="4" fill="#0B1220" stroke={CYAN} strokeWidth="0.9" />
            <text x={x + 33} y={y + 17.5} textAnchor="middle" fill="#E8EEF7" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Toolkit (F-06): Dynamo scripts, Revit families, rebar model, software. */
function Toolkit() {
  return (
    <section id="toolkit" aria-labelledby="toolkit-title" className="relative py-24 md:py-32">
      <div className="page">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-6">
            <Eyebrow index="04">Toolkit</Eyebrow>
            <SplitHeading
              id="toolkit-title"
              lines={["Scripts, families", "and the software behind them."]}
              className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl"
            />
            <p className="measure mt-6 text-steel">
              The repetitive work is automated, the content is parametric, and the toolset covers authoring through to
              4D and the common data environment.
            </p>
          </div>
          <Reveal stagger={0} className="col-span-12 lg:col-span-6">
            <figure className="card overflow-hidden">
              <Picture
                name="t1"
                alt="Exploded axonometric of a typical floor: structure in amber, walls in cyan, services in green"
                sizesAttr="(min-width: 1024px) 50vw, 100vw"
                imgClassName="aspect-[16/9] h-auto w-full object-cover"
              />
              <figcaption className="label border-t border-gridline px-4 py-2 text-[0.625rem] text-steel">
                Illustrative image · exploded floor, discipline colours
              </figcaption>
            </figure>
          </Reveal>
        </div>

        <h3 className="label mt-16 text-blueprint">Dynamo automation</h3>
        <Reveal className="mt-4 grid gap-6 md:grid-cols-2">
          {DYNAMO_SCRIPTS.map((s) => (
            <article key={s.title} className="card p-5">
              <h4 className="font-display text-lg font-semibold">{s.title}</h4>
              <p className="mt-2 text-sm text-cloud/80">{s.body}</p>
              <div className="mt-4 rounded-lg border border-gridline bg-ink/60 p-3 blueprint-grid">
                <DynamoGraph nodes={s.nodes} />
              </div>
            </article>
          ))}
        </Reveal>

        <h3 className="label mt-14 text-blueprint">Parametric Revit families</h3>
        <Reveal className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {REVIT_FAMILIES.map((f) => (
            <FamilyCard key={f.name} family={f} />
          ))}
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          <Reveal stagger={0} className="lg:col-span-4">
            <Link to="/projects/g2-rebar-model" data-cursor="view" className="card card-hover group block h-full p-5">
              <p className="label text-blueprint">Rebar detailing</p>
              <h4 className="mt-2 font-display text-lg font-semibold group-hover:text-blueprint">G+2 Rebar Model</h4>
              <p className="mt-2 text-sm text-cloud/80">
                Footings, columns, beams and slabs reinforced in 3D with Naviate, with junction congestion checked
                before steel fixing.
              </p>
              <p className="label mt-4 text-[0.6875rem] text-blueprint">Open case study →</p>
            </Link>
          </Reveal>
          <Reveal as="dl" className="grid gap-px overflow-hidden rounded-[12px] border border-gridline bg-gridline sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {SOFTWARE_GROUPS.map((g) => (
              <div key={g.group} className="bg-surface/95 p-4">
                <dt className="label text-[0.6875rem] text-steel">{g.group}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {g.items.map((i) => (
                    <span key={i} className="rounded border border-gridline px-2 py-0.5 text-sm text-cloud/90">
                      {i}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </Reveal>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <CvLink className="btn btn-secondary" label="Download CV" requestLabel="Request CV" />
          <a
            className="link text-sm"
            href="/#contact"
            onClick={(e) => {
              e.preventDefault();
              navigate("/#contact");
            }}
          >
            Ask about a script or family
          </a>
        </div>
      </div>
    </section>
  );
}

export default Toolkit;
