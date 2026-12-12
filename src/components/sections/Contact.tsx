import { SITE } from "../../data/site";
import CvLink from "../ui/CvLink";
import { Eyebrow, SplitHeading } from "../ui/Reveal";
import type { CSSProperties } from "react";
import { useInViewOnce } from "../../lib/hooks";

/**
 * Tagline whose words pop up one after another like bubbles, then keep
 * floating gently. Text is cloud white; `accents` colours single key words
 * (trailing punctuation stays white).
 */
function BubbleLine({ text, accents = {} }: { text: string; accents?: Record<string, string> }) {
  const [ref, seen] = useInViewOnce<HTMLParagraphElement>(0.4);
  const words = text.split(" ");
  return (
    <p ref={ref} className={`bubble-line mt-4 font-display text-3xl leading-tight font-semibold text-cloud sm:text-4xl ${seen ? "is-in" : ""}`}>
      {words.map((w, i) => (
        <span key={i} className="bubble-word" style={{ "--i": i } as CSSProperties}>
          {(() => {
            const [, core, punct] = /^(.*?)([.,!?;:]*)$/.exec(w) ?? [w, w, ""];
            const accent = accents[core];
            return accent ? (
              <>
                <span className={accent}>{core}</span>
                {punct}
              </>
            ) : (
              w
            );
          })()}
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </p>
  );
}

/**
 * Contact (F-08, F-09): email, LinkedIn and CV. No phone number is published. Content sits on
 * the left so the finished tower in the film stays visible on the right.
 */
function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="scrim scrim-left relative pt-24 pb-10 md:pt-32">
      <div className="page grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7 xl:col-span-6">
          <Eyebrow index="06">Contact</Eyebrow>
          <SplitHeading
            id="contact-title"
            lines={["Let's build", "the next one twice."]}
            className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl xl:text-6xl"
          />
          <BubbleLine text="First in BIM, then on site." accents={{ BIM: "text-blueprint", site: "text-amber" }} />
          <p className="measure mt-6 text-lg text-cloud/85">
            Open to BIM coordination and VDC roles, and to freelance or contract modelling, across the UAE and GCC.
            Based in {SITE.base} · {SITE.visa}.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={`mailto:${SITE.email}`}>
              Send an email
            </a>
            <CvLink className="btn btn-secondary" label="Download CV" requestLabel="Request CV" />
          </div>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            <li className="sm:col-span-2">
              <a className="card card-hover flex flex-col p-4" href={`mailto:${SITE.email}`}>
                <span className="label text-steel">Email</span>
                <span className="mt-1 break-all text-cloud">{SITE.email}</span>
              </a>
            </li>
            <li className={__HAS_CV__ ? undefined : "sm:col-span-2"}>
              <a className="card card-hover flex flex-col p-4" href={SITE.linkedin} target="_blank" rel="noreferrer noopener">
                <span className="label text-steel">LinkedIn</span>
                <span className="mt-1 text-cloud">in/mdimran-khan</span>
              </a>
            </li>
            {__HAS_CV__ ? (
              <li>
                <a className="card card-hover flex flex-col p-4" href={SITE.cv} download>
                  <span className="label text-steel">CV</span>
                  <span className="mt-1 text-cloud">Download PDF</span>
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <footer className="page mt-24 flex flex-col gap-2 border-t border-gridline/70 pt-6 text-sm text-steel sm:flex-row sm:justify-between">
        <p>
          © {new Date().getFullYear()} {SITE.name}
        </p>
        <p className="label text-[0.6875rem]">LOD 100 → 500 · drawn in data, built on site</p>
      </footer>
    </section>
  );
}

export default Contact;
