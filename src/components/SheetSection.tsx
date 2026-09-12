import type { ReactNode } from "react";

export interface SheetSectionProps {
  id: string;
  /** Drawing number, e.g. "S-100". Real information, not decoration. */
  sheet?: string;
  title: string;
  /** Which side of the viewport the panel sits on, so the model stays legible. */
  align?: "left" | "right";
  /** Widens the panel for multi-column content such as the project tiles. */
  wide?: boolean;
  /** Panels sit at the same scroll depth as the camera keyframe they trigger. */
  children?: ReactNode;
}

/**
 * One full-viewport scroll station. The id must match a SECTIONS entry —
 * ScrollTrigger binds to `#section-<id>` to advance the camera.
 */
function SheetSection({
  id,
  sheet = "",
  title,
  align = "right",
  wide = false,
  children = null,
}: SheetSectionProps) {
  return (
    <section
      id={`section-${id}`}
      aria-label={title}
      className={`relative flex min-h-screen w-full items-center px-5 py-24 sm:px-10 lg:px-20 ${
        align === "right" ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`sheet-frame pointer-events-auto w-full p-6 sm:p-8 ${
          wide ? "max-w-3xl" : "max-w-xl"
        }`}
      >
        <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-steel pb-3">
          <h2 className="font-display text-2xl font-medium tracking-tight sm:text-3xl">
            {title}
          </h2>
          {sheet ? (
            <span className="font-mono text-eyebrow tracking-drafting text-blueprint">
              {sheet}
            </span>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}

export default SheetSection;
