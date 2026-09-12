import { useEffect, useMemo, useState } from "react";
import Overlay from "./components/Overlay";
import SheetNav from "./components/SheetNav";
import SceneCanvas from "./three/SceneCanvas";
import useScrollOrchestrator from "./scroll/useScrollOrchestrator";

export interface AppProps {
  /** Force-disable the 3D layer, e.g. for a print or screenshot build. */
  disableScene?: boolean;
}

function usePrefersReducedMotion(): boolean {
  const query = useMemo(
    () =>
      typeof window === "undefined"
        ? null
        : window.matchMedia("(prefers-reduced-motion: reduce)"),
    [],
  );
  const [reduced, setReduced] = useState(() => query?.matches ?? false);

  useEffect(() => {
    if (!query) return undefined;
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [query]);

  return reduced;
}

function App({ disableScene = false }: AppProps) {
  const reducedMotion = usePrefersReducedMotion();

  useScrollOrchestrator({ reducedMotion });

  return (
    <div id="scroll-track" className="relative w-full">
      {disableScene ? null : <SceneCanvas />}
      <SheetNav />
      <main className="pointer-events-none relative lg:pl-56">
        <Overlay />
      </main>
    </div>
  );
}

export default App;
