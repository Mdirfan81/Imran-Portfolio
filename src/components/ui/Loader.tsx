import { useEffect, useState } from "react";
import { useUI } from "../../store/ui";

const FLOORS = 12;
/** The page never waits longer than this for the first film frame. */
const MAX_WAIT = 900;

/**
 * A tower outline lights up floor by floor (CSS only) until the first film
 * frame is on screen, or MAX_WAIT at the latest. The page is already rendered
 * underneath, so a slow film never holds the content back.
 */
function Loader() {
  const done = useUI((s) => s.loaderDone);
  const setDone = useUI((s) => s.setLoaderDone);
  const [gone, setGone] = useState(done);

  useEffect(() => {
    const t = window.setTimeout(setDone, MAX_WAIT);
    return () => window.clearTimeout(t);
  }, [setDone]);

  useEffect(() => {
    if (!done) return undefined;
    const t = window.setTimeout(() => setGone(true), 400);
    return () => window.clearTimeout(t);
  }, [done]);

  if (gone) return null;

  return (
    <div
      role="status"
      className={`fixed inset-0 z-[80] grid place-items-center bg-ink transition-opacity duration-300 ${done ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="flex flex-col items-center gap-6">
        <svg width="96" height="160" viewBox="0 0 96 160" aria-hidden="true">
          <line x1="4" y1="156" x2="92" y2="156" stroke="#2A3B57" />
          {Array.from({ length: FLOORS }, (_, i) => (
            <rect
              key={i}
              className="loader-floor"
              x="24"
              y={141 - i * 11}
              width="48"
              height="9"
              fill="none"
              strokeWidth="1"
              style={{ animationDelay: `${i * 60}ms` }}
            />
          ))}
          <line x1="80" y1="156" x2="80" y2="10" stroke="#F59E0B" />
          <line x1="40" y1="10" x2="92" y2="10" stroke="#F59E0B" />
          <rect x="54" y="14" width="6" height="5" fill="#F59E0B" />
        </svg>
        <p className="label text-steel">Loading model</p>
      </div>
    </div>
  );
}

export default Loader;
