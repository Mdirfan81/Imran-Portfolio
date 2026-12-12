import { useEffect, useRef } from "react";
import { JOURNEY } from "../../data/site";
import { useReducedMotion } from "../../lib/hooks";
import CvLink from "../ui/CvLink";
import Picture from "../ui/Picture";
import { Eyebrow, SplitHeading } from "../ui/Reveal";

/**
 * Journey (§4): a vertical timeline drawn as a building section. Each level
 * lights up as it passes the middle of the viewport and stays lit.
 */
function Journey() {
  const list = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>(".level") ?? []);
    if (reduced) {
      items.forEach((el) => el.classList.add("is-lit"));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) el.classList.add("is-lit");
          else if (e.boundingClientRect.top > window.innerHeight / 2) el.classList.remove("is-lit");
        });
      },
      { rootMargin: "0px 0px -50% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduced]);

  return (
    <section id="journey" aria-labelledby="journey-title" className="scrim scrim-left relative py-24 md:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-30 lg:block">
        <Picture
          name="j1"
          alt=""
          sizesAttr="50vw"
          className="block h-full"
          imgClassName="h-full w-full object-cover object-center [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,black_40%),linear-gradient(transparent,black_15%,black_85%,transparent)]"
        />
      </div>

      <div className="page relative grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7">
          <Eyebrow index="05">Journey</Eyebrow>
          <SplitHeading
            id="journey-title"
            lines={["Built level by level."]}
            className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl"
          />

          <ol ref={list} className="relative mt-12">
            {/* The section line: one continuous column through every level. */}
            <span aria-hidden="true" className="absolute top-2 bottom-0 left-[11px] w-px bg-gridline" />
            {JOURNEY.map((r) => (
              <li key={r.level} className="level relative pb-12 pl-12 last:pb-0">
                <span
                  aria-hidden="true"
                  className="level-marker absolute top-1.5 left-0 h-[23px] w-[23px] rounded-full border border-gridline bg-ink"
                />
                <span aria-hidden="true" className="level-slab absolute top-[17px] left-7 h-px w-10 bg-blueprint" />
                <p className="label text-blueprint">
                  {r.period ? `${r.level} · ${r.period}` : r.level}
                </p>
                <h3 className="mt-2 text-2xl font-semibold">{r.title}</h3>
                <p className="mt-1 text-steel">
                  {r.org} — {r.location}
                </p>
                <ul className="measure mt-3 space-y-1.5 text-sm text-cloud/85">
                  {r.points.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2.5 h-px w-3 shrink-0 bg-steel" />
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className="mt-12">
            <CvLink className="btn btn-secondary" label="Download the full CV" requestLabel="Request the full CV" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Journey;
