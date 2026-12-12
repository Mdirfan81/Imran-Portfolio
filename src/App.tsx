import { useEffect } from "react";
import Nav from "./components/ui/Nav";
import Cursor from "./components/ui/Cursor";
import Home from "./pages/Home";
import CaseStudy from "./pages/CaseStudy";
import NotFound from "./pages/NotFound";
import { usePath } from "./lib/router";
import { initSmoothScroll } from "./lib/smoothScroll";

/**
 * Three layers (§5): the scroll film (canvas), small real-time 3D moments
 * (WebGL), and this DOM layer on top — always crisp, selectable, accessible.
 */
function App() {
  const path = usePath();
  useEffect(() => initSmoothScroll(0.1), []);

  const project = /^\/projects\/([\w-]+)\/?$/.exec(path);
  const page =
    path === "/" || path === "/index.html" ? (
      <Home />
    ) : project ? (
      <CaseStudy slug={project[1]} />
    ) : (
      <NotFound />
    );

  return (
    <>
      <a
        href="#main"
        className="btn btn-primary fixed top-2 left-2 z-[100] -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Nav />
      {page}
      <Cursor />
    </>
  );
}

export default App;
