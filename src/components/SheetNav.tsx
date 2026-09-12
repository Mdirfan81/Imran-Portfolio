import { SECTIONS } from "../config/sections";
import { useUIStore } from "../store/sceneState";

export interface SheetNavProps {
  /** Hidden below this breakpoint to protect small-screen reading width. */
  className?: string;
}

/**
 * The drawing index. Doubles as scroll position readout — the active row is
 * the sheet currently on screen, which is also the camera keyframe in play.
 */
function SheetNav({ className = "" }: SheetNavProps) {
  const activeIndex = useUIStore((state) => state.activeIndex);

  return (
    <nav
      aria-label="Drawing index"
      className={`pointer-events-auto fixed top-0 left-0 z-20 hidden h-full flex-col justify-center gap-16 px-6 py-8 lg:flex ${className}`}
    >
      <a
        href="#section-hero"
        className="font-mono text-eyebrow tracking-drafting text-chalk/70 transition-colors hover:text-signal"
      >
        M. Imran Khan
      </a>

      <ol className="flex flex-col gap-3">
        {SECTIONS.map((section, index) => {
          const isActive = index === activeIndex;
          return (
            <li key={section.id}>
              <a
                href={`#section-${section.id}`}
                aria-current={isActive ? "true" : undefined}
                className="group flex items-center gap-3 py-1"
              >
                <span
                  className={`h-px transition-all duration-300 ${
                    isActive ? "w-8 bg-signal" : "w-4 bg-steel group-hover:w-6"
                  }`}
                />
                <span
                  className={`font-mono text-eyebrow tracking-drafting transition-colors ${
                    isActive
                      ? "text-chalk"
                      : "text-chalk/45 group-hover:text-chalk/80"
                  }`}
                >
                  {section.sheet}
                </span>
                <span
                  className={`font-display text-sm transition-opacity ${
                    isActive
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-70"
                  }`}
                >
                  {section.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default SheetNav;
