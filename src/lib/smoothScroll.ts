/**
 * Lenis-style smooth wheel scrolling (§8: "Lenis on desktop, native on touch,
 * lerp 0.1"), written in-house because Lenis isn't installed. The page still
 * scrolls natively — this only eases wheel input toward a target — so
 * keyboard, scrollbar and find-in-page all keep working.
 *
 * Opt out inside an element with `data-lenis-prevent` (model viewer, lightbox).
 */
interface Smooth {
  scrollTo: (y: number, immediate?: boolean) => void;
  destroy: () => void;
}

let instance: Smooth | null = null;

/**
 * Fired after an instant jump (Back/Forward restore, deep link) so scroll-
 * smoothed layers like the film snap to the new position instead of gliding.
 */
export const SNAP_EVENT = "portfolio:scroll-snap";
export function announceSnap(): void {
  window.dispatchEvent(new Event(SNAP_EVENT));
}

export function initSmoothScroll(lerp = 0.1): () => void {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced || instance) return () => undefined;

  let target = window.scrollY;
  let current = target;
  let raf = 0;
  let last = 0;
  let animating = false;

  const max = () => document.documentElement.scrollHeight - window.innerHeight;
  const clamp = (v: number) => Math.max(0, Math.min(max(), v));

  const tick = (now: number) => {
    const dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    // Frame-rate independent lerp.
    const k = 1 - Math.pow(1 - lerp, dt / 16.7);
    current += (target - current) * k;
    if (Math.abs(target - current) < 0.5) {
      current = target;
      animating = false;
    }
    window.scrollTo(0, current);
    if (animating) raf = requestAnimationFrame(tick);
    else last = 0;
  };

  const start = () => {
    if (animating) return;
    animating = true;
    raf = requestAnimationFrame(tick);
  };

  const onWheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const el = e.target as Element | null;
    if (el?.closest?.("[data-lenis-prevent]")) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    if (!animating) current = target = window.scrollY;
    target = clamp(target + e.deltaY * unit);
    start();
  };

  // Grabbing the scrollbar or pressing a key mid-glide: let go at once, or the
  // animation would fight the visitor for the scroll position.
  const release = () => {
    if (!animating) return;
    cancelAnimationFrame(raf);
    animating = false;
    last = 0;
    current = target = window.scrollY;
  };

  // Keyboard, scrollbar or anchor jumps: adopt the native position.
  const onScroll = () => {
    if (!animating) current = target = window.scrollY;
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointerdown", release, { passive: true });
  window.addEventListener("keydown", release);

  instance = {
    scrollTo: (y, immediate = false) => {
      target = clamp(y);
      if (immediate) {
        cancelAnimationFrame(raf);
        animating = false;
        current = target;
        window.scrollTo(0, target);
      } else {
        if (!animating) current = window.scrollY;
        start();
      }
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", release);
      window.removeEventListener("keydown", release);
      instance = null;
    },
  };
  return instance.destroy;
}

/** Scroll to an element by hash, smoothly unless reduced motion is on. */
export function scrollToHash(hash: string, immediate = false): void {
  const id = decodeURIComponent(hash.replace(/^#/, ""));
  const el = id === "top" ? document.body : document.getElementById(id);
  if (!el) return;
  const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
  const rect = el.getBoundingClientRect();
  // Elements marked data-scroll-center (project cards) land mid-screen;
  // sections land with their top just under the nav.
  const centre = el instanceof HTMLElement && "scrollCenter" in el.dataset;
  const y =
    id === "top"
      ? 0
      : centre
        ? rect.top + window.scrollY - Math.max(navH, (window.innerHeight + navH - rect.height) / 2)
        : rect.top + window.scrollY - navH;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instance) instance.scrollTo(y, immediate || reduced);
  else window.scrollTo({ top: y, behavior: immediate || reduced ? "auto" : "smooth" });
  if (immediate) announceSnap();
  if (el instanceof HTMLElement && id !== "top") {
    // Move focus for keyboard users; only make non-focusable elements
    // programmatically focusable (never pull a link out of the tab order).
    if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }
}
