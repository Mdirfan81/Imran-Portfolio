import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { MEDIA } from "../../data/site";
import { useInView, useInViewOnce, useReducedMotion } from "../../lib/hooks";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";

const Panorama = lazy(() => import("../three/Panorama"));

/*
 * 4D media (source: src/asserts/Construction_animation_of_towers.mp4):
 *   ffmpeg -i <source> -an -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
 *          -movflags +faststart public/media/4d-sequence.mp4
 */
const SEQUENCE = { src: "/media/4d-sequence.mp4", poster: "/media/4d-sequence-poster.webp" };

const WORKFLOW = ["Revit model", "WBS", "Synchro 4D Pro", "Baseline programme", "4D simulation", "Planned vs actual"];

const CAPABILITIES = [
  {
    tag: "4D",
    title: "Construction sequencing",
    body: "Revit model linked to the programme through a WBS in Synchro 4D Pro, so the build order can be watched floor by floor before work starts.",
  },
  {
    tag: "4D",
    title: "Planned vs actual tracking",
    body: "Site progress replayed against the baseline, month by month, with delayed elements flagged in colour so slippage is visible early.",
  },
  {
    tag: "5D",
    title: "Model-based quantities",
    body: "Quantities and BOQs taken straight from the model, so estimates follow every design change instead of being re-measured.",
  },
  {
    tag: "VR",
    title: "VR design review",
    body: "Enscape walkthroughs and panoramas so clients and site teams review the model at eye level, where clashes are obvious.",
  },
];

/** The method as a strip of steps that light up in turn once in view. */
function Workflow() {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.4);
  return (
    <div ref={ref} className={`workflow border-t border-gridline p-4 sm:p-5 ${seen ? "is-in" : ""}`}>
      <p className="label text-xs md:text-[0.6875rem] text-steel">How the 4D runs</p>
      <ol aria-label="4D workflow" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {WORKFLOW.map((step, i) => (
          <li key={step} className="workflow-step label flex items-center gap-2 rounded-md border px-3 py-2.5" style={{ "--i": i } as CSSProperties}>
            <span className="workflow-num">{String(i + 1).padStart(2, "0")}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The 4D film, looping silently while on screen. Shown whole and in its own
 * colours: the Gantt bars, week stamps and status legend are the point.
 */
function SequenceFilm() {
  const reduced = useReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>("0px");
  // Nothing is downloaded until the film is about a screen away.
  const [nearRef, near] = useInView<HTMLElement>("100% 0px");
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v || reduced) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, reduced]);

  return (
    <figure ref={nearRef}>
      <div ref={ref} className="overflow-hidden rounded-t-[11px]">
        <video
          ref={video}
          src={SEQUENCE.src}
          poster={near ? SEQUENCE.poster : undefined}
          muted
          loop
          playsInline
          preload="none"
          controls={reduced}
          disablePictureInPicture
          aria-label="Synchro 4D Pro simulation: three towers and a podium build up level by level on the baseline programme, then planned and actual progress are compared side by side at week 105"
          className="block aspect-video w-full"
        />
      </div>
      <figcaption className="label flex items-center gap-2 border-t border-gridline px-4 py-2.5 text-xs md:text-[0.6875rem] text-steel sm:px-5">
        <span className="h-1.5 w-1.5 rounded-full bg-mep" aria-hidden="true" />
        Synchro 4D Pro · baseline sequencing → planned vs actual
      </figcaption>
    </figure>
  );
}

/** 4D · 5D · VR (F-07, F-11): Synchro sequencing, planned vs actual, quantities, VR. */
function Media() {
  const [pano, setPano] = useState<(typeof MEDIA.panoramas)[number] | null>(null);
  const hasMedia = MEDIA.videos.length + MEDIA.panoramas.length > 0;

  return (
    <section id="media" aria-labelledby="media-title" className="scrim relative py-24 md:py-32">
      <div className="page grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5">
          <Eyebrow index="04">4D · 5D · VR</Eyebrow>
          <SplitHeading
            id="media-title"
            lines={["Sequence it, track it,", "before anyone builds it."]}
            className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl"
          />
          <Reveal as="ul" className="mt-8 space-y-6">
            {CAPABILITIES.map((c) => (
              <li key={c.title} className="border-l border-gridline pl-4">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <span className="label rounded border border-amber/60 px-1.5 py-0.5 text-xs md:text-[0.6875rem] text-amber">{c.tag}</span>
                  {c.title}
                </h3>
                <p className="mt-1 text-sm text-cloud/80">{c.body}</p>
              </li>
            ))}
          </Reveal>
        </div>

        <div className="col-span-12 space-y-8 lg:col-span-7">
          {/* One solid box: film, caption and workflow. */}
          <div className="card bg-surface">
            <SequenceFilm />
            <Workflow />
          </div>

          {hasMedia ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {MEDIA.videos.map((v) => (
                <figure key={v.src} className="card overflow-hidden">
                  <video controls playsInline preload="none" poster={v.poster} className="aspect-video w-full bg-ink">
                    <source src={v.src} type="video/mp4" />
                    {v.captions ? <track kind="captions" src={v.captions} srcLang="en" label="English" default /> : null}
                  </video>
                  <figcaption className="label px-4 py-2 text-[0.6875rem] text-steel">{v.title}</figcaption>
                </figure>
              ))}
              {MEDIA.panoramas.map((p) => (
                <button
                  key={p.src}
                  type="button"
                  data-cursor="view"
                  onClick={() => setPano(p)}
                  className="card card-hover p-5 text-left"
                >
                  <p className="label text-blueprint">360° panorama</p>
                  <p className="mt-2 font-display text-lg font-semibold">{p.title}</p>
                  <p className="mt-1 text-sm text-steel">Drag to look around. Gyroscope on phones.</p>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {pano ? (
        <Suspense fallback={null}>
          <Panorama src={pano.src} title={pano.title} onClose={() => setPano(null)} />
        </Suspense>
      ) : null}
    </section>
  );
}

export default Media;
