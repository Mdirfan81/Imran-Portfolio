import { SITE } from "../../data/site";
import { useInView, useIsMobile, useReducedMotion } from "../../lib/hooks";
import { navigate } from "../../lib/router";
import HeroFilm from "./HeroFilm";

function RisingName({ text }: { text: string }) {
  let i = 0;
  return (
    <>
      {text.split(" ").map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap">
          {word.split("").map((ch) => {
            i += 1;
            return (
              <span key={i} className="rise-letter" style={{ animationDelay: `${0.25 + i * 0.03}s` }}>
                {ch}
              </span>
            );
          })}
          {w < text.split(" ").length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** Hero (F-02): name, role, positioning line and both actions above the fold. */
function Hero() {
  const isMobile = useIsMobile();
  const reduced = useReducedMotion();
  // Fully off-screen and back again replays the build film.
  const [ref, inView] = useInView<HTMLDivElement>("0px");

  return (
    <section id="top" aria-labelledby="hero-title" className="relative flex min-h-[100svh] items-center pt-[var(--nav-h)]">
      <div className="page relative z-10 grid w-full grid-cols-12 gap-6 py-16">
        <div className="col-span-12">
          <p className="label text-blueprint">
            {SITE.role} · {SITE.base}
          </p>
          <h1
            id="hero-title"
            className="mt-5 text-[clamp(1.75rem,7.2vw,4.25rem)] leading-[1.02] font-bold whitespace-nowrap text-cloud"
          >
            <span className="sr-only">
              {SITE.name}, {SITE.role}
            </span>
            <span aria-hidden="true">
              <RisingName text={SITE.name} />
            </span>
          </h1>
          <p className="mt-6 max-w-[22ch] font-display text-2xl leading-snug font-semibold text-cloud md:max-w-none md:text-[clamp(1rem,2.1vw,1.5rem)] md:whitespace-nowrap">
            {SITE.positioning}
          </p>
          <p className="measure mt-5 text-base text-steel sm:text-lg">{SITE.subline}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              className="btn btn-primary"
              href="/#projects"
              onClick={(e) => {
                e.preventDefault();
                navigate("/#projects");
              }}
            >
              View projects
            </a>
            <a className="btn btn-secondary" href={SITE.cv} download>
              Download CV
            </a>
          </div>
        </div>
      </div>

      <div ref={ref} aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
        {isMobile ? null : <HeroFilm active={inView} animate={!reduced} />}
      </div>

      <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2" aria-hidden="true">
        <span className="label text-[0.625rem] text-steel">Scroll · L00 → L07</span>
        <span className="relative block h-10 w-px overflow-hidden bg-gridline">
          <span className="scroll-cue absolute inset-0 bg-blueprint" />
        </span>
      </div>
    </section>
  );
}

export default Hero;
