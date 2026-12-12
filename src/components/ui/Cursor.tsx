import { useEffect, useRef } from "react";
import { useFinePointer, useReducedMotion } from "../../lib/hooks";

/** Things the cursor "snaps" to, like a CAD object snap. */
const SNAP = 'a, button, [role="button"], label, select, summary, [data-cursor="snap"]';
/** Text fields keep the native I-beam. */
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, [contenteditable="true"]';
/** Snapping to anything larger than this would just outline a whole card. */
const SNAP_MAX_W = 420;
const SNAP_MAX_H = 160;
const IDLE = 18; // px: the pick box when not over anything
const PAD = 7; // px: gap around a snapped element

/**
 * Desktop cursor (§3), drawn like a CAD pick box:
 * - an amber point sits exactly on the pointer;
 * - four corner brackets trail it, and snap around buttons and links,
 *   the way object snap locks onto geometry;
 * - a live X / Y readout follows while moving, then fades;
 * - a click drops a dimension-ring ripple;
 * - over `data-cursor="view"` the brackets give way to the "View" ring.
 * Never rendered on touch devices or with reduce-motion. Transform only.
 */
function Cursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const dot = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return undefined;
    const root = document.documentElement;
    root.classList.add("has-cursor");

    let x = -100;
    let y = -100;
    // Pick box: centre and size, eased toward their targets each frame.
    let bx = x;
    let by = y;
    let bw = IDLE;
    let bh = IDLE;
    let raf = 0;
    let view = false;
    let text = false;
    let snapEl: Element | null = null;
    let idleTimer = 0;
    let pressed = false;
    /** The page scrolled under a still pointer: look again at what is there. */
    let moved = false;

    /** The loop sleeps once everything has settled; any input wakes it. */
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const setState = (cls: string, on: boolean) => layer.current?.classList.toggle(cls, on);

    /** Updates view / text / snap state for whatever is under the pointer. */
    const evaluate = (t: Element | null) => {
      const isView = Boolean(t?.closest?.('[data-cursor="view"]'));
      if (isView !== view) {
        view = isView;
        ring.current?.classList.toggle("is-view", view);
        setState("is-view", view);
      }

      const isText = Boolean(t?.closest?.(TEXT));
      if (isText !== text) {
        text = isText;
        setState("is-text", text);
      }

      let s: Element | null = isView || isText ? null : (t?.closest?.(SNAP) ?? null);
      if (s) {
        const r = s.getBoundingClientRect();
        if (r.width > SNAP_MAX_W || r.height > SNAP_MAX_H) s = null;
      }
      if (s !== snapEl) {
        snapEl = s;
        setState("is-snap", Boolean(s));
      }
    };

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      evaluate(e.target as Element | null);
      wake();

      if (coords.current) {
        coords.current.textContent = `X ${String(Math.round(x)).padStart(4, "0")}  Y ${String(Math.round(y)).padStart(4, "0")}`;
      }
      setState("is-moving", true);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => setState("is-moving", false), 900);
    };

    const loop = () => {
      if (moved) {
        moved = false;
        if (x >= 0) evaluate(document.elementFromPoint(x, y));
      }
      let tx = x;
      let ty = y;
      let tw = IDLE;
      let th = IDLE;
      if (snapEl) {
        const r = snapEl.getBoundingClientRect();
        // The element moved away from the pointer (a click that scrolls the
        // page, a route change, a layout shift): look again at what is under
        // the pointer instead of following the element off screen.
        const inside =
          snapEl.isConnected &&
          x >= r.left - PAD &&
          x <= r.right + PAD &&
          y >= r.top - PAD &&
          y <= r.bottom + PAD;
        if (!inside) evaluate(document.elementFromPoint(x, y));
      }
      if (snapEl) {
        const r = snapEl.getBoundingClientRect();
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
        tw = r.width + PAD * 2;
        th = r.height + PAD * 2;
      }
      // Press: shrink the box in place. (A CSS `scale` here would also scale
      // the translate and throw the box toward the top-left corner.)
      if (pressed) {
        tw *= 0.78;
        th *= 0.78;
      }
      const k = snapEl ? 0.28 : 0.2;
      bx += (tx - bx) * k;
      by += (ty - by) * k;
      bw += (tw - bw) * 0.25;
      bh += (th - bh) * 0.25;

      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
      if (coords.current) coords.current.style.transform = `translate3d(${x + 16}px, ${y + 14}px, 0)`;
      if (box.current) {
        box.current.style.transform = `translate3d(${bx - bw / 2}px, ${by - bh / 2}px, 0)`;
        box.current.style.width = `${bw}px`;
        box.current.style.height = `${bh}px`;
      }
      // While snapped, keep following: the element may move or animate.
      const settled =
        !snapEl && Math.abs(tx - bx) + Math.abs(ty - by) + Math.abs(tw - bw) + Math.abs(th - bh) < 0.1;
      raf = settled ? 0 : requestAnimationFrame(loop);
    };

    const down = (e: PointerEvent) => {
      pressed = true;
      wake();
      setState("is-down", true);
      const l = layer.current;
      if (!l) return;
      const ripple = document.createElement("span");
      ripple.className = "cursor-ripple";
      ripple.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      l.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    };
    const up = () => {
      pressed = false;
      wake();
      setState("is-down", false);
    };
    const scroll = () => {
      moved = true;
      wake();
    };
    const leave = () => {
      x = y = -100;
      setState("is-out", true);
      wake();
    };
    const enter = () => setState("is-out", false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    wake();
    return () => {
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
      window.clearTimeout(idleTimer);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={layer} aria-hidden="true" className="cad-cursor pointer-events-none fixed inset-0 z-[70]">
      <div ref={box} className="cursor-box absolute top-0 left-0">
        <i />
        <i />
        <i />
        <i />
        <b className="cursor-hair" />
      </div>
      <div ref={dot} className="absolute top-0 left-0">
        <span className="cursor-dot" />
      </div>
      <div ref={coords} className="cursor-coords label absolute top-0 left-0" />
      <div ref={ring} className="cursor-ring absolute top-0 left-0">
        <span className="label">View</span>
      </div>
    </div>
  );
}

export default Cursor;
