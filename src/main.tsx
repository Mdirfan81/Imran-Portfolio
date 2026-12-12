import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { SITE } from "./data/site";
import "./styles/index.css";

// A tab left open across a new deploy asks for files that no longer exist:
// reload once to pick up the new version. Never while offline, and at most
// once a minute, so it can't loop.
window.addEventListener("vite:preloadError", () => {
  if (!navigator.onLine) return;
  try {
    const key = "portfolio:reloaded-at";
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60_000) return;
    sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
  } catch {
    // Storage blocked: stay on the page, the part that failed shows a fallback.
  }
});

/** Last resort if the page itself can't render: the visitor can still get in touch. */
const crashed = (
  <main className="page grid min-h-[100svh] content-center gap-6 py-16">
    <h1 className="text-4xl font-semibold">{SITE.name}</h1>
    <p className="measure text-lg text-steel">Something went wrong while showing this page. Reloading usually fixes it.</p>
    <p className="flex flex-wrap gap-3">
      <a className="btn btn-primary" href="/">
        Reload
      </a>
      <a className="btn btn-secondary" href={`mailto:${SITE.email}`}>
        Send an email
      </a>
    </p>
  </main>
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary fallback={crashed}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
