import { useEffect } from "react";
import ScrollFilm from "../components/film/ScrollFilm";
import Loader from "../components/ui/Loader";
import Hero from "../components/sections/Hero";
import About from "../components/sections/About";
import Process from "../components/sections/Process";
import Projects from "../components/sections/Projects";
// Toolkit is hidden for now. To bring it back, uncomment this import, the
// <Toolkit /> block below and its SECTIONS entry in data/site.ts.
// import Toolkit from "../components/sections/Toolkit";
import Media from "../components/sections/Media";
import Journey from "../components/sections/Journey";
import Contact from "../components/sections/Contact";
import { SECTIONS, SITE } from "../data/site";
import { useHead } from "../lib/hooks";
import { watchFrameBudget } from "../lib/perf";
import { scrollToHash } from "../lib/smoothScroll";
import { isRestoringScroll } from "../lib/router";
import { useUI } from "../store/ui";

/** Start of a film act (§6). The film maps each act onto the scroll between markers. */
const Act = ({ n }: { n: number }) => <div data-act={n} aria-hidden="true" />;

/** Short gap where the film shows at full strength between sections. */
const Breather = ({ short = false }: { short?: boolean }) => (
  <div data-breather aria-hidden="true" className={short ? "h-[20vh] md:h-[30vh]" : "h-[35vh] md:h-[55vh] motion-reduce:h-16"} />
);

/** The home scroll story: one building, five acts, eight sections. */
function Home() {
  const setActive = useUI((s) => s.setActiveSection);
  const setQuality = useUI((s) => s.setQuality);

  useHead(
    `${SITE.name} — ${SITE.role}, ${SITE.base}`,
    "BIM & VDC Engineer delivering clash-free, construction-ready LOD 100–500 models for data centres, high-rise and metro projects across the UAE, India, Singapore and Saudi Arabia.",
  );

  // Active section → nav highlight and level indicator.
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [setActive]);

  useEffect(() => {
    // Coming from another page to a section (e.g. /#p-hong-kah-metro) — unless
    // Back is restoring a saved position, which must win. A fresh load has no
    // hash: the router drops it so the page starts at the top.
    if (window.location.hash && !isRestoringScroll()) {
      const hash = window.location.hash;
      window.setTimeout(() => {
        if (!isRestoringScroll()) scrollToHash(hash, true);
      }, 350);
    }
  }, []);

  // Frame budget guard (§8): sustained slow frames → lighter frame set, no tilt.
  useEffect(() => watchFrameBudget(() => setQuality("low")), [setQuality]);

  return (
    <>
      <ScrollFilm />
      <Loader />
      <main id="main" className="relative z-10">
        <Act n={1} />
        <Hero />
        <Breather short />
        <About />
        <Breather />
        <Act n={2} />
        <Process />
        <Breather />
        <Act n={3} />
        <Projects />
        {/* <Breather short />
        <Toolkit /> */}
        <Breather />
        <Act n={4} />
        <Media />
        <Breather short />
        <Journey />
        {/* Act 05 starts before the breather: Contact is shorter than a screen,
            so the lights switch on in the gap and finish lit behind Contact. */}
        <Act n={5} />
        <Breather />
        <Contact />
      </main>
    </>
  );
}

export default Home;
