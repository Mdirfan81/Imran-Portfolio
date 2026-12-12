import { useEffect, useState } from "react";
import { useInViewOnce, useReducedMotion } from "../../lib/hooks";

/** Counts from 0 to `value` once, over 1.2 s, when it comes into view (§8). */
function Counter({ value, prefix = "", suffix = "" }: { value: number; prefix?: string; suffix?: string }) {
  const [ref, seen] = useInViewOnce<HTMLSpanElement>(0.4);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!seen) return undefined;
    if (reduced) {
      setShown(value);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const u = Math.min(1, (now - start) / 1200);
      const eased = 1 - Math.pow(1 - u, 3);
      setShown(Math.round(value * eased));
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value, reduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {/* Screen readers get the final value, not the animation. */}
      <span className="sr-only">
        {prefix}
        {value}
        {suffix}
      </span>
      <span aria-hidden="true">
        {prefix}
        {shown}
        {suffix}
      </span>
    </span>
  );
}

export default Counter;
