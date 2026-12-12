import { useHead } from "../lib/hooks";
import { Link } from "../lib/router";
import { SITE } from "../data/site";

/** 404 — the unfinished floor (§12 E1, drawn rather than rendered). */
function NotFound() {
  useHead(`Page not found — ${SITE.name}`, "This floor hasn't been built yet.");
  return (
    <main id="main" className="blueprint-grid grid min-h-screen place-items-center px-4 pt-[var(--nav-h)]">
      <div className="flex flex-col items-center text-center">
        <svg width="220" height="150" viewBox="0 0 220 150" aria-hidden="true">
          <g stroke="#38BDF8" strokeOpacity="0.35" strokeDasharray="4 4" fill="none">
            <rect x="30" y="20" width="160" height="40" />
          </g>
          <rect x="20" y="104" width="180" height="10" fill="#121C2E" stroke="#8FA3BF" />
          {[40, 90, 140, 180].map((x) => (
            <g key={x}>
              <rect x={x - 5} y="64" width="10" height="40" fill="#121C2E" stroke="#8FA3BF" />
              <path d={`M${x - 3} 64v-10M${x} 64v-12M${x + 3} 64v-10`} stroke="#F59E0B" />
            </g>
          ))}
          <circle cx="110" cy="98" r="4" fill="#F59E0B" />
          <line x1="0" x2="220" y1="140" y2="140" stroke="#2A3B57" />
        </svg>
        <p className="label mt-8 text-blueprint">Error 404 · Level not found</p>
        <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">This floor hasn't been built yet.</h1>
        <p className="mt-4 max-w-md text-steel">The page you're after isn't in the model. The rest of the building is.</p>
        <Link to="/" className="btn btn-primary mt-8">
          Back to the site
        </Link>
      </div>
    </main>
  );
}

export default NotFound;
