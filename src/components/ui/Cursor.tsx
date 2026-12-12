import { useEffect, useRef } from "react";
import { useFinePointer, useReducedMotion } from "../../lib/hooks";

/**
 * Desktop cursor (§3): a small crosshair that grows into a "view" ring over
 * anything marked `data-cursor="view"`. Never rendered on touch devices.
 * Moves with transform only.
 */
function Cursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return undefined;
    document.documentElement.classList.add("has-cursor");
    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let raf = 0;
    let view = false;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const over = (e.target as Element | null)?.closest?.('[data-cursor="view"]');
      if (Boolean(over) !== view) {
        view = Boolean(over);
        ring.current?.classList.toggle("is-view", view);
      }
    };
    const loop = () => {
      rx += (x - rx) * 0.22;
      ry += (y - ry) * 0.22;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const leave = () => {
      x = y = -100;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]">
      <div ref={dot} className="absolute top-0 left-0">
        <svg width="18" height="18" viewBox="0 0 18 18" className="-translate-x-1/2 -translate-y-1/2">
          <path d="M9 0v6M9 12v6M0 9h6M12 9h6" stroke="#38BDF8" strokeWidth="1.2" />
        </svg>
      </div>
      <div ref={ring} className="cursor-ring absolute top-0 left-0">
        <span className="label">View</span>
      </div>
    </div>
  );
}

export default Cursor;
