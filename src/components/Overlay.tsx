import Reveal from "./Reveal";
import SheetSection from "./SheetSection";
import {
  HEADLINE_METRICS,
  PROFILE,
  PROJECTS,
  ROLES,
  SEQUENCING_STEPS,
  SKILL_GROUPS,
  SOFTWARE,
} from "../data/resume";

/**
 * Everything the reader touches lives here, above the canvas and fully
 * decoupled from it. No component in this tree imports three.js.
 */
function Overlay() {
  return (
    <div className="relative z-10 w-full">
      {/* A-000 — the model is the hero; copy stays out of its way. */}
      <section
        id="section-hero"
        className="relative flex min-h-screen flex-col justify-end px-5 pb-16 sm:px-10 lg:px-20"
      >
        <p className="font-mono text-eyebrow tracking-drafting text-blueprint">
          Abu&nbsp;Dhabi · open to UAE &amp; GCC
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight font-medium tracking-tight text-chalk sm:text-6xl">
          {PROFILE.name}
        </h1>
        <p className="mt-2 font-display text-xl text-chalk/70 sm:text-2xl">
          {PROFILE.title}
        </p>
        <Reveal
          as="dl"
          stagger={0.1}
          className="mt-10 grid max-w-4xl grid-cols-2 gap-px border border-steel bg-steel sm:grid-cols-4"
        >
          {HEADLINE_METRICS.map((metric) => (
            <div
              key={metric.mono}
              className="bg-ink px-4 py-5 transition-colors duration-300 hover:bg-graphite"
            >
              <dt className="font-mono text-eyebrow tracking-drafting text-blueprint">
                {metric.mono}
              </dt>
              <dd className="mt-2 font-display text-4xl leading-none font-medium whitespace-nowrap text-chalk">
                {metric.value}
              </dd>
              <dd className="mt-2 text-sm text-chalk/60">{metric.label}</dd>
            </div>
          ))}
        </Reveal>
        <p className="mt-10 font-mono text-eyebrow tracking-drafting text-chalk/45">
          Scroll to strip back the slabs
        </p>
      </section>

      {/* A-001 */}
      <SheetSection
        id="profile"
        sheet="A-001"
        title="What I deliver"
        align="right"
      >
        <p className="text-base leading-relaxed text-chalk/80">
          {PROFILE.summary}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-4 font-mono text-sm">
          <div>
            <dt className="text-eyebrow tracking-drafting text-chalk/50">
              Based
            </dt>
            <dd className="mt-1">{PROFILE.base}</dd>
          </div>
          <div>
            <dt className="text-eyebrow tracking-drafting text-chalk/50">
              Visa
            </dt>
            <dd className="mt-1">{PROFILE.visa}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-eyebrow tracking-drafting text-chalk/50">
              Education
            </dt>
            <dd className="mt-1">{PROFILE.education}</dd>
          </div>
        </dl>
      </SheetSection>

      {/* S-100 — the frame is exposed behind this panel. */}
      <SheetSection
        id="experience"
        sheet="S-100"
        title="Career frame"
        align="left"
      >
        <Reveal as="ol" stagger={0.12} className="flex flex-col gap-8">
          {ROLES.map((role) => (
            <li
              key={role.company}
              className="border-l border-steel pl-5 transition-colors duration-300 hover:border-signal"
            >
              <p className="font-mono text-eyebrow tracking-drafting text-signal">
                {role.period}
              </p>
              <h3 className="mt-2 font-display text-lg font-medium">
                {role.title}
              </h3>
              <p className="text-sm text-chalk/60">
                {role.company} — {role.location}
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-chalk/75">
                {role.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </li>
          ))}
        </Reveal>
      </SheetSection>

      {/* M-200 */}
      <SheetSection
        id="skills"
        sheet="M-200"
        title="Technical scope"
        align="right"
      >
        <Reveal
          as="dl"
          stagger={0.09}
          className="flex flex-col gap-px bg-steel"
        >
          {SKILL_GROUPS.map((group) => (
            <div
              key={group.discipline}
              className="group grid grid-cols-3 gap-4 bg-graphite px-4 py-4 transition-colors duration-300 hover:bg-steel"
            >
              <dt className="font-mono text-eyebrow tracking-drafting text-blueprint transition-colors group-hover:text-signal">
                {group.discipline}
              </dt>
              <dd className="col-span-2 text-sm leading-relaxed text-chalk/80">
                {group.items.join(" · ")}
              </dd>
            </div>
          ))}
        </Reveal>
        <Reveal
          as="ul"
          stagger={0.04}
          className="mt-7 flex flex-wrap gap-2 border-t border-steel pt-6"
        >
          {SOFTWARE.map((tool) => (
            <li
              key={tool}
              className="border border-steel px-3 py-1 font-mono text-xs whitespace-nowrap text-chalk/70 transition duration-200 hover:-translate-y-0.5 hover:border-signal hover:text-signal"
            >
              {tool}
            </li>
          ))}
        </Reveal>
      </SheetSection>

      {/* A-300 */}
      <SheetSection
        id="projects"
        sheet="A-300"
        title="Projects delivered"
        align="left"
        wide
      >
        <Reveal as="ul" stagger={0.1} className="grid gap-4 sm:grid-cols-2">
          {PROJECTS.map((project) => (
            <li
              key={project.code}
              className="group flex flex-col border border-steel bg-graphite/70 p-5 transition duration-300 ease-out hover:z-10 hover:-translate-y-1 hover:scale-[1.03] hover:border-signal hover:bg-graphite hover:shadow-lg hover:shadow-ink/60"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-base leading-tight font-medium">
                  {project.name}
                </h3>
                <span className="font-mono text-eyebrow tracking-drafting whitespace-nowrap text-signal">
                  LOD {project.lod}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-chalk/55">
                {project.type} — {project.location}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-chalk/80">
                {project.summary}
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-5 pt-4">
                {project.metrics.map((metric) => (
                  <p key={metric.label} className="font-mono text-sm">
                    <span className="text-blueprint transition-colors group-hover:text-signal">
                      {metric.value}
                    </span>{" "}
                    <span className="text-chalk/55">{metric.label}</span>
                  </p>
                ))}
              </div>
            </li>
          ))}
        </Reveal>
      </SheetSection>

      {/* 4D-400 */}
      <SheetSection
        id="sequencing"
        sheet="4D-400"
        title="4D sequencing"
        align="right"
      >
        <p className="text-base leading-relaxed text-chalk/80">
          Baseline programmes linked to the model in Synchro 4D Pro, then
          tracked planned against actual week by week so the site team can see
          slippage before it reaches the critical path.
        </p>
        <Reveal
          as="ol"
          stagger={0.12}
          className="mt-6 flex flex-col gap-px bg-steel"
        >
          {SEQUENCING_STEPS.map((step, index) => (
            <li
              key={step}
              className="group flex items-center gap-4 bg-graphite px-4 py-3 transition-colors duration-300 hover:bg-steel"
            >
              <span className="font-mono text-eyebrow text-blueprint transition-colors group-hover:text-signal">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-sm text-chalk">{step}</span>
              <span className="ml-auto h-px w-6 bg-steel transition-all duration-300 group-hover:w-12 group-hover:bg-signal" />
            </li>
          ))}
        </Reveal>
      </SheetSection>

      {/* A-999 */}
      <SheetSection
        id="contact"
        sheet="A-999"
        title="Start a conversation"
        align="left"
      >
        <p className="text-base leading-relaxed text-chalk/80">
          Available for BIM coordination and VDC delivery roles across the UAE
          and wider GCC. Employment visa is transferable.
        </p>
        <Reveal stagger={0.12} className="mt-6 flex flex-wrap gap-3">
          <a
            className="border border-signal bg-signal px-5 py-3 font-mono text-eyebrow tracking-drafting text-ink transition duration-200 hover:-translate-y-0.5 hover:bg-transparent hover:text-signal"
            href={`mailto:${PROFILE.email}`}
          >
            Email me
          </a>
          <a
            className="border border-steel px-5 py-3 font-mono text-eyebrow tracking-drafting text-chalk transition duration-200 hover:-translate-y-0.5 hover:border-blueprint hover:text-blueprint"
            href={`https://${PROFILE.linkedin}`}
            rel="noreferrer noopener"
            target="_blank"
          >
            LinkedIn
          </a>
        </Reveal>
      </SheetSection>
    </div>
  );
}

export default Overlay;
