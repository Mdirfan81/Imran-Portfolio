import { METRICS, SITE } from "../../data/site";
import Counter from "../ui/Counter";
import CvLink from "../ui/CvLink";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";
import { navigate } from "../../lib/router";

/** About + stats: summary, five headline numbers, location, education. */
function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="scrim scrim-left relative py-24 md:py-32">
      <div className="page grid grid-cols-12 gap-6 md:gap-8">
        <div className="col-span-12 lg:col-span-7">
          <Eyebrow index="01">About</Eyebrow>
          <SplitHeading
            id="about-title"
            lines={["Models that hold up", "on site, not just on screen."]}
            className="mt-5 text-[clamp(1.75rem,8.6vw,2.25rem)] leading-[1.05] font-semibold sm:text-5xl xl:text-6xl"
          />
          <Reveal as="div" className="measure mt-8 space-y-3 text-lg text-cloud/90">
            {SITE.summary.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </Reveal>
        </div>

        <Reveal stagger={0} className="col-span-12 sm:col-span-8 lg:col-span-4 lg:col-start-9">
          <div className="card p-6">
            <div className="flex items-center gap-4">
              {/* No photo supplied yet — monogram tile until a real one arrives. */}
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg border border-gridline bg-ink font-display text-2xl font-bold text-blueprint">
                {SITE.monogram}
              </div>
              <div>
                <p className="font-display text-lg font-semibold">{SITE.name}</p>
                <p className="text-sm text-steel">{SITE.role}</p>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-1 gap-4 text-sm">
              <div>
                <dt className="label text-steel">Based</dt>
                <dd className="mt-1">{SITE.base} · open to UAE &amp; GCC</dd>
              </div>
              <div>
                <dt className="label text-steel">Education</dt>
                <dd className="mt-1">{SITE.education}</dd>
              </div>
            </dl>
          </div>
        </Reveal>

        <Reveal
          as="dl"
          stagger={0.08}
          className="col-span-12 mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-gridline bg-gridline sm:grid-cols-3 lg:grid-cols-5"
        >
          {METRICS.map((m) => (
            <div key={m.label} className="flex flex-col bg-surface/95 p-5 last:col-span-2 lg:last:col-span-1">
              <dt className="label order-2 mt-2 text-blueprint">{m.label}</dt>
              <dd className="order-1 font-display text-3xl font-semibold whitespace-nowrap sm:text-4xl text-cloud xl:text-5xl">
                <Counter value={m.value} prefix={m.prefix} suffix={m.suffix} />
              </dd>
              <dd className="order-3 mt-1 text-sm text-steel">{m.note}</dd>
            </div>
          ))}
        </Reveal>

        <div className="col-span-12 mt-4 flex flex-wrap items-center gap-4">
          <CvLink className="btn btn-secondary" label="Download CV" requestLabel="Request CV" />
          <a
            className="link text-sm"
            href="/#contact"
            onClick={(e) => {
              e.preventDefault();
              navigate("/#contact");
            }}
          >
            Or start a conversation
          </a>
        </div>
      </div>
    </section>
  );
}

export default About;
