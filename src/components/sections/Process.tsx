import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROCESS, SITE } from "../../data/site";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";
import { navigate } from "../../lib/router";
import { useIsDesktop, useIsMobile, useReducedMotion } from "../../lib/hooks";

gsap.registerPlugin(ScrollTrigger);

/** Small isometric line drawings standing in for P1–P5 until they exist. */
function StepIcon({ id }: { id: string }) {
  const c = "#38BDF8";
  const a = "#F59E0B";
  const common = { fill: "none", strokeWidth: 1.4, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
      {id === "design" && (
        <>
          <path d="M8 40 32 52 56 40 32 28Z" stroke={c} {...common} />
          <path d="M20 40 32 46 44 40 32 34Z" stroke={c} {...common} strokeOpacity="0.5" />
          <path d="M40 18 52 30" stroke={a} {...common} />
        </>
      )}
      {id === "model" && (
        <>
          <path d="M16 46 32 54 48 46 32 38Z" stroke={a} {...common} />
          <path d="M16 46V22M48 46V22M32 54V30M16 22 32 30 48 22 32 14Z" stroke={c} {...common} />
          <path d="M16 34 32 42 48 34" stroke={c} {...common} strokeOpacity="0.5" />
        </>
      )}
      {id === "coordinate" && (
        <>
          <path d="M8 26h48v8H8z" stroke={a} {...common} />
          <path d="M30 8v48" stroke="#34D399" {...common} strokeWidth={3} />
          <circle cx="30" cy="30" r="7" stroke="#EF4444" {...common} />
        </>
      )}
      {id === "sequence" && (
        <>
          <path d="M8 50h48" stroke={c} {...common} />
          <path d="M10 46h10M27 46V34h10v12M44 46V20h10v26" stroke={a} {...common} />
          <circle cx="15" cy="50" r="2" fill={c} />
          <circle cx="32" cy="50" r="2" fill={c} />
          <circle cx="49" cy="50" r="2" fill={c} />
        </>
      )}
      {id === "deliver" && (
        <>
          <path d="M10 18h22v34H10z" stroke={c} {...common} />
          <path d="M14 26h14M14 32h14M14 38h10" stroke={c} {...common} strokeOpacity="0.5" />
          <path d="M38 52V24l8-6 8 6v28z" stroke={a} {...common} />
        </>
      )}
    </svg>
  );
}

function Step({ step, index }: { step: (typeof PROCESS)[number]; index: number }) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <StepIcon id={step.id} />
        <p className="label text-blueprint">Step {String(index + 1).padStart(2, "0")} / 05</p>
      </div>
      <h3 className="mt-4 text-3xl font-semibold sm:text-4xl">{step.title}</h3>
      <p className="measure mt-4 text-lg text-cloud/85">{step.body}</p>
      <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tools">
        {step.tools.map((t) => (
          <li key={t} className="label rounded-md border border-gridline bg-ink/60 px-2.5 py-1.5 text-steel">
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Process (§4): pinned for five viewport heights on desktop (shorter on
 * tablet) while the film builds the model behind it; steps cross-fade with
 * scroll. Mobile and reduce-motion get a plain list — no long pins.
 */
function Process() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const desktop = useIsDesktop();
  const mobile = useIsMobile();
  const pinned = !mobile && !reduced;
  const [step, setStep] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pinned) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: desktop ? "+=400%" : "+=220%",
        pin: true,
        onUpdate: (self) => setStep(Math.min(PROCESS.length - 1, Math.floor(self.progress * PROCESS.length))),
      });
    });
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [pinned, desktop]);

  return (
    <section
      ref={ref}
      id="process"
      aria-labelledby="process-title"
      className={`relative ${pinned ? "flex h-[100svh] items-center pt-[var(--nav-h)]" : "py-24 md:py-32"}`}
    >
      <div className="page grid w-full grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-6">
          <Eyebrow index="02">Process</Eyebrow>
          <SplitHeading
            id="process-title"
            lines={["From first line", "to finished building."]}
            className="mt-5 text-4xl leading-[1.05] font-semibold sm:text-5xl"
          />

          {pinned ? (
            <>
              <ol className="mt-8 flex gap-2" aria-label="Steps">
                {PROCESS.map((s, i) => (
                  <li key={s.id} className="flex-1">
                    <span className="sr-only">{s.title}</span>
                    <span
                      className={`block h-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-blueprint" : "bg-gridline"}`}
                      aria-hidden="true"
                    />
                  </li>
                ))}
              </ol>
              <div className="relative mt-8 min-h-[22rem]" aria-live="polite">
                {PROCESS.map((s, i) => (
                  <div
                    key={s.id}
                    className="absolute inset-0 transition-[opacity,transform] duration-500 ease-[var(--ease-out-3)]"
                    style={{
                      opacity: i === step ? 1 : 0,
                      transform: `translateY(${i === step ? 0 : i < step ? -16 : 16}px)`,
                    }}
                    aria-hidden={i !== step}
                  >
                    <Step step={s} index={i} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Reveal as="ol" className="mt-10 space-y-12">
              {PROCESS.map((s, i) => (
                <li key={s.id}>
                  <Step step={s} index={i} />
                </li>
              ))}
            </Reveal>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a className="btn btn-secondary" href={SITE.cv} download>
              Download CV
            </a>
            <a
              className="link text-sm"
              href="/#projects"
              onClick={(e) => {
                e.preventDefault();
                navigate("/#projects");
              }}
            >
              See it applied in the projects
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Process;
