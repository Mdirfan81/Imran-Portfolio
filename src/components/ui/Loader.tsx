import { useEffect, useState } from "react";
import { useUI } from "../../store/ui";

/**
 * Tower outline draws itself while Act 01 frames load, showing a real
 * percentage; skips after 2.5 s regardless (§8).
 */
function Loader() {
  const progress = useUI((s) => s.loadProgress);
  const done = useUI((s) => s.loaderDone);
  const setDone = useUI((s) => s.setLoaderDone);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(setDone, 2500);
    return () => window.clearTimeout(t);
  }, [setDone]);

  useEffect(() => {
    if (progress >= 1) setDone();
  }, [progress, setDone]);

  useEffect(() => {
    if (!done) return undefined;
    const t = window.setTimeout(() => setGone(true), 600);
    return () => window.clearTimeout(t);
  }, [done]);

  if (gone) return null;
  const pct = Math.round(progress * 100);
  const floors = 12;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[80] grid place-items-center bg-ink transition-opacity duration-500 ${done ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="flex flex-col items-center gap-6">
        <svg width="96" height="160" viewBox="0 0 96 160" aria-hidden="true">
          <line x1="4" y1="156" x2="92" y2="156" stroke="#2A3B57" />
          {Array.from({ length: floors }, (_, i) => {
            const lit = progress * floors > i;
            const y = 150 - i * 11;
            return (
              <rect
                key={i}
                x="24"
                y={y - 9}
                width="48"
                height="9"
                fill="none"
                stroke={lit ? "#38BDF8" : "#2A3B57"}
                strokeWidth="1"
                style={{ transition: "stroke 0.3s" }}
              />
            );
          })}
          <line x1="80" y1="156" x2="80" y2="10" stroke="#F59E0B" />
          <line x1="40" y1="10" x2="92" y2="10" stroke="#F59E0B" />
          <rect x="54" y="14" width="6" height="5" fill="#F59E0B" />
        </svg>
        <p className="label text-steel">
          Loading model <span className="text-cloud tabular-nums">{pct}%</span>
        </p>
      </div>
    </div>
  );
}

export default Loader;
