import { useEffect, useState, type MouseEvent } from "react";
import { SECTIONS, SITE } from "../../data/site";
import { navigate, usePath } from "../../lib/router";
import { useUI } from "../../store/ui";
import CvLink from "./CvLink";

const LINKS = SECTIONS.filter((s) => s.id !== "top");

/** "About" takes you to the very top of the page (the hero), not the About section. */
const target = (id: string) => (id === "about" ? "top" : id);

/** True while the page is moving down; false again on any scroll up. */
function useScrollingDown(enabled: boolean): boolean {
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!enabled) return undefined;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setDown(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);
  return down;
}

function Monogram() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect x="0.5" y="0.5" width="33" height="33" rx="6" fill="#121C2E" stroke="#2A3B57" />
      {/* I · K drawn as strokes so it stays sharp at any size; amber leg as the accent. */}
      <g fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 9.5h6M11 9.5v15M8 24.5h6M18.5 9.5v15M26 9.5 18.5 17" stroke="#38BDF8" />
        <path d="M22.25 13.25 26.5 24.5" stroke="#F59E0B" />
      </g>
    </svg>
  );
}

/**
 * Sticky navigation (F-10) with a section-progress indicator drawn as
 * building levels on the right edge: the tower grows as you scroll down.
 */
function Nav() {
  const path = usePath();
  const onHome = path === "/";
  const active = useUI((s) => s.activeSection);
  const [open, setOpen] = useState(false);
  const ctaHidden = useScrollingDown(onHome);
  const activeIndex = SECTIONS.findIndex((s) => s.id === active);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /** `exact` skips the About → top mapping (used by the level indicator). */
  const go = (id: string, exact = false) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setOpen(false);
    navigate(`/#${exact ? id : target(id)}`);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-[var(--nav-h)] border-b border-gridline/60 bg-ink lg:bg-ink/75 lg:backdrop-blur-md">
        <div className="page flex h-full items-center justify-between gap-6">
          <a href="/#top" onClick={go("top")} className="flex items-center gap-3" aria-label={`${SITE.name} ${SITE.role}, home`}>
            <Monogram />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="font-display text-sm font-semibold text-cloud">{SITE.name}</span>
              <span className="label text-[0.6875rem] text-steel">{SITE.role}</span>
            </span>
          </a>

          <nav aria-label="Sections" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {LINKS.map((s) => {
                // At the top of the page (hero) the About link is the current one.
                const current = onHome && (s.id === active || (s.id === "about" && active === "top"));
                return (
                  <li key={s.id}>
                    <a
                      href={`/#${target(s.id)}`}
                      onClick={go(s.id)}
                      aria-current={current ? "location" : undefined}
                      className={`label rounded-md px-3 py-2 transition-colors duration-150 ${current ? "text-cloud" : "text-steel hover:text-cloud"}`}
                    >
                      {s.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <CvLink className="btn btn-secondary hidden !min-h-[38px] !py-2 sm:inline-flex" label="CV" requestLabel="CV" />
            <button
              type="button"
              className="btn btn-ghost !min-h-[40px] !px-3 lg:!hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        {open ? (
          <nav id="mobile-menu" aria-label="Sections" data-lenis-prevent className="max-h-[calc(100svh-var(--nav-h))] overflow-y-auto overscroll-contain border-b border-gridline bg-ink lg:hidden">
            <ul className="page grid grid-cols-2 gap-1 py-4">
              {LINKS.map((s) => (
                <li key={s.id}>
                  <a href={`/#${target(s.id)}`} onClick={go(s.id)} className="flex items-center gap-3 rounded-md px-2 py-3 text-cloud">
                    <span className="label text-blueprint">{s.level}</span>
                    {s.label}
                  </a>
                </li>
              ))}
              <li className="col-span-2 pt-2">
                <CvLink className="btn btn-secondary w-full" label="Download CV" requestLabel="Request CV" />
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      {onHome ? (
        <nav
          aria-label="Page progress"
          className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 xl:block"
        >
          <ol className="flex flex-col-reverse">
            {SECTIONS.map((s, i) => {
              const built = i <= activeIndex;
              const current = i === activeIndex;
              return (
                <li key={s.id}>
                  <a
                    href={`/#${s.id}`}
                    onClick={go(s.id, true)}
                    aria-current={current ? "location" : undefined}
                    className="group flex min-h-6 items-center justify-end gap-2"
                  >
                    <span
                      className={`label rounded bg-ink/85 px-1.5 py-0.5 text-[0.625rem] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 ${current ? "text-amber" : "text-steel"}`}
                    >
                      {s.level} {s.label}
                    </span>
                    <span
                      className={`block h-2.5 w-7 rounded-[2px] border transition-colors duration-300 ${
                        current
                          ? "border-amber bg-amber"
                          : built
                            ? "border-blueprint bg-blueprint/30"
                            : "border-gridline bg-transparent"
                      }`}
                    />
                  </a>
                </li>
              );
            })}
          </ol>
          <span className="mt-1.5 ml-auto block h-px w-9 bg-steel" aria-hidden="true" />
        </nav>
      ) : null}

      {/* Mobile: sticky Contact button (§8 responsive). Steps aside while
          scrolling down, so it never sits on the line being read. */}
      {onHome && active !== "top" && active !== "contact" ? (
        <a
          href="/#contact"
          onClick={go("contact")}
          inert={ctaHidden}
          className={`btn btn-primary fixed right-4 bottom-4 z-40 shadow-lg shadow-ink/60 transition-[translate,opacity] duration-300 md:hidden ${ctaHidden ? "translate-y-20 opacity-0" : ""}`}
        >
          Contact
        </a>
      ) : null}
    </>
  );
}

export default Nav;
