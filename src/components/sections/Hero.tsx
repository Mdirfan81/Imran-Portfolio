import { useEffect, useState } from "react";
import { SITE } from "../../data/site";
import { useInView, useIsMobile, useReducedMotion } from "../../lib/hooks";
import { navigate } from "../../lib/router";
import CvLink from "../ui/CvLink";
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

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>+=";

/**
 * Decodes like a CAD readout: each character cycles through glyphs and
 * locks in left to right. Spaces and punctuation stay put, and the label is
 * monospaced, so nothing shifts. Screen readers get the plain text.
 */
function DecodeText({ text, animate, delay = 300, duration = 1100 }: { text: string; animate: boolean; delay?: number; duration?: number }) {
  const [shown, setShown] = useState(animate ? "" : text);

  useEffect(() => {
    if (!animate) {
      setShown(text);
      return undefined;
    }
    let raf = 0;
    let start = 0;
    let lastSwap = 0;
    const tick = (now: number) => {
      if (!start) start = now + delay;
      const p = Math.max(0, (now - start) / duration);
      if (now - lastSwap > 45 || p >= 1) {
        lastSwap = now;
        const locked = Math.floor(p * text.length);
        setShown(
          text
            .split("")
            .map((ch, i) => {
              if (i < locked || !/[A-Za-z0-9]/.test(ch)) return ch;
              if (now < start) return i === 0 ? "_" : " ";
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            })
            .join(""),
        );
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, animate, delay, duration]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="whitespace-pre">
        {shown}
      </span>
    </>
  );
}

/** Wraps `phrase` inside `text` in the flowing blueprint → amber gradient. */
function Highlight({ text, phrase }: { text: string; phrase: string }) {
  const at = text.indexOf(phrase);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-flow">{phrase}</span>
      {text.slice(at + phrase.length)}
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
    <section id="top" aria-labelledby="hero-title" className="scrim scrim-hero relative flex min-h-[100svh] items-center pt-[var(--nav-h)]">
      <div className="page relative z-10 grid w-full grid-cols-12 gap-6 py-16 short:py-5">
        <div className="col-span-12">
          <p className="label decode-label text-blueprint">
            <DecodeText text={`${SITE.role} · ${SITE.base}`} animate={!reduced} />
            <span aria-hidden="true" className="decode-caret" />
          </p>
          <h1
            id="hero-title"
            className="mt-5 text-[clamp(1.75rem,7.2vw,4.25rem)] short:mt-3 short:text-5xl leading-[1.02] font-bold whitespace-nowrap text-cloud"
          >
            <span className="sr-only">
              {SITE.name}, {SITE.role}
            </span>
            <span aria-hidden="true">
              <RisingName text={SITE.name} />
            </span>
          </h1>
          <p className="mt-6 short:mt-3 max-w-[22ch] font-display text-2xl leading-snug font-semibold text-cloud md:max-w-none md:text-[clamp(1rem,2.1vw,1.5rem)] md:whitespace-nowrap">
            <Highlight text={SITE.positioning} phrase="buildable reality" />
          </p>
          <p className="measure mt-5 short:mt-3 text-base text-steel sm:text-lg md:text-cloud/85">{SITE.subline}</p>
          <div className="mt-9 short:mt-5 flex flex-wrap gap-3">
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
            <CvLink className="btn btn-secondary" label="Download CV" requestLabel="Request CV" />
          </div>
        </div>
      </div>

      <div ref={ref} aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
        {isMobile ? null : <HeroFilm active={inView} animate={!reduced} />}
      </div>

      <div className="absolute bottom-6 left-1/2 z-10 flex short:hidden -translate-x-1/2 flex-col items-center gap-2" aria-hidden="true">
        <span className="label text-xs md:text-[0.6875rem] text-steel">Scroll · L00 → L06</span>
        <span className="relative block h-10 w-px overflow-hidden bg-gridline">
          <span className="scroll-cue absolute inset-0 bg-blueprint" />
        </span>
      </div>
    </section>
  );
}

export default Hero;
