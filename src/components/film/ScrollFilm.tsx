import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ACTS, type FilmManifest } from "./acts";
import { FramePlayer } from "./FramePlayer";
import Picture from "../ui/Picture";
import { isLiteDevice, isSlowConnection, useIsMobile, useReducedMotion } from "../../lib/hooks";
import { useUI } from "../../store/ui";
import { SNAP_EVENT } from "../../lib/smoothScroll";

interface Geometry {
  /** Page Y where each act starts, from `[data-act]` markers. */
  anchors: number[];
  max: number;
  /** Scroll Y at which each breather is centred, and its reach. */
  breathers: { at: number; reach: number }[];
  /** Page Y where the hero section ends. */
  heroEnd: number;
}

function measure(): Geometry {
  const y = window.scrollY;
  const anchors = ACTS.map((a) => {
    const el = document.querySelector(`[data-act="${a.n}"]`);
    return el ? el.getBoundingClientRect().top + y : 0;
  });
  const vh = window.innerHeight;
  const breathers = Array.from(document.querySelectorAll<HTMLElement>("[data-breather]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { at: r.top + y + r.height / 2 - vh / 2, reach: r.height / 2 + vh * 0.35 };
  });
  const hero = document.getElementById("top");
  const heroEnd = hero ? hero.getBoundingClientRect().bottom + y : 0;
  return { anchors, max: document.documentElement.scrollHeight - vh, breathers, heroEnd };
}

/**
 * Film opacity: hidden behind the hero (it has its own build video, and the
 * two layered read as clutter), fading in as the hero scrolls away.
 */
function heroFade(y: number, g: Geometry): number {
  if (g.heroEnd <= 0) return 1;
  const u = Math.min(1, Math.max(0, (y - g.heroEnd * 0.3) / (g.heroEnd * 0.5)));
  return u * u * (3 - 2 * u);
}

/** Which act a scroll position is in, and the film time it maps to. */
function locate(y: number, g: Geometry): { act: number; t: number } {
  let act = 0;
  for (let i = ACTS.length - 1; i >= 0; i -= 1) {
    if (y >= g.anchors[i]) {
      act = i;
      break;
    }
  }
  const start = g.anchors[act];
  const end = act === ACTS.length - 1 ? g.max : g.anchors[act + 1];
  const local = end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : 0;
  const a = ACTS[act];
  return { act, t: a.t0 + local * (a.t1 - a.t0) };
}

/**
 * 1 behind text sections, falling toward 0 in a breather gap. Text stays
 * readable in and around the gaps because every section carries its own
 * scrim (`.scrim` in index.css) that scrolls with it.
 */
function dimAt(y: number, g: Geometry): number {
  let strength = 0;
  for (const b of g.breathers) {
    const u = Math.max(0, 1 - Math.abs(y - b.at) / b.reach);
    strength = Math.max(strength, u * u * (3 - 2 * u));
  }
  return 1 - 0.6 * strength;
}

/**
 * Layer 1 (§5): the pre-rendered five-act film, fixed behind everything and
 * scrubbed by one scroll position. Falls back to one still per act with a
 * cross-fade under reduce-motion, a slow connection, or missing frames.
 */
function ScrollFilm() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const quality = useUI((s) => s.quality);
  const setLoaderDone = useUI((s) => s.setLoaderDone);
  const slow = useMemo(() => isSlowConnection(), []);
  const [manifest, setManifest] = useState<FilmManifest | "missing" | null>(null);
  const [stillAct, setStillAct] = useState(0);
  const playerRef = useRef<FramePlayer | null>(null);
  const debugRef = useRef<HTMLPreElement>(null);
  // Add ?debug to the URL to see which mode the film is in and why.
  const debug = useMemo(() => new URLSearchParams(window.location.search).has("debug"), []);

  useEffect(() => {
    let alive = true;
    fetch("/frames/manifest.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((m: FilmManifest) => alive && setManifest(m))
      .catch(() => alive && setManifest("missing"));
    return () => {
      alive = false;
    };
  }, []);

  const useStills = reduced || slow || manifest === "missing";
  const stillsReason = reduced
    ? "reduce motion is on (OS setting)"
    : slow
      ? "slow connection / data saver"
      : manifest === "missing"
        ? "frames not found at /frames/manifest.json"
        : "";
  // `useStills` already rules out "missing" (TS narrows through the alias).
  const film = !useStills && manifest ? manifest : null;
  // The 9:16 set is only for narrow screens: stretched over a wide window it
  // is blurry and badly cropped. Slow frames lower canvas resolution instead.
  const mobileSet = isMobile;
  // The hero only has its own video from md up; on phones the film stays.
  const hideOnHero = useRef(!isMobile);
  hideOnHero.current = !isMobile;
  const applyHeroFade = (y: number, g: Geometry) => {
    if (layerRef.current) layerRef.current.style.opacity = hideOnHero.current ? heroFade(y, g).toFixed(3) : "1";
  };

  // ── Film mode ───────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!film || !canvas) return undefined;

    const player = new FramePlayer(canvas, film, { mobile: mobileSet, lite: isLiteDevice(), onFirstFrame: setLoaderDone });
    playerRef.current = player;
    player.setMaxDpr(useUI.getState().quality === "low" ? 1 : 1.5);

    let geo = measure();
    const proxy = { y: 0 };

    const render = () => {
      const { act, t } = locate(proxy.y, geo);
      player.setTime(t, act);
      if (dimRef.current) dimRef.current.style.opacity = dimAt(proxy.y, geo).toFixed(3);
      applyHeroFade(proxy.y, geo);
      if (debugRef.current) {
        const st = player.stats();
        debugRef.current.textContent =
          `FILM · ${st.set}
act ${act + 1} ${ACTS[act].name} · t ${t.toFixed(2)}s
frame ${st.index + 1}/${st.count} · loaded ${st.loaded} · decoded ${st.decoded}
scroll ${Math.round(proxy.y)} / ${Math.round(geo.max)}`;
      }
    };

    // Scroll smoothing (§6: scrub ~1 s, linear). Hand-rolled instead of a
    // GSAP scrub so a restored position (Back from a case study, deep link)
    // can SNAP: the scrub always glided from wherever it was, which made the
    // film race through hundreds of frames on return.
    let target = window.scrollY;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60;
      last = now;
      // Time constant 0.28 s → ~97% caught up after 1 s.
      proxy.y += (target - proxy.y) * (1 - Math.exp(-dt / 0.28));
      if (Math.abs(target - proxy.y) < 0.5) proxy.y = target;
      render();
      if (proxy.y !== target) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        last = 0;
      }
    };
    const onScroll = () => {
      target = window.scrollY;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const snap = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      proxy.y = target = window.scrollY;
      render();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(SNAP_EVENT, snap);

    const onResize = () => player.resize();
    window.addEventListener("resize", onResize);
    // Anything that changes the page height (fonts, images, the project
    // filter, rotation) moves the act markers: measure them again.
    let measureRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(measureRaf);
      measureRaf = requestAnimationFrame(() => {
        geo = measure();
        render();
      });
    });
    const main = document.getElementById("main");
    if (main) ro.observe(main);

    proxy.y = window.scrollY;
    render();
    player.start();
    // In-between frames wait until the page itself has finished loading.
    let warmTimer = 0;
    const warm = () => {
      warmTimer = window.setTimeout(() => player.warmUp(), 300);
    };
    if (document.readyState === "complete") warm();
    else window.addEventListener("load", warm, { once: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(SNAP_EVENT, snap);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", warm);
      window.clearTimeout(warmTimer);
      cancelAnimationFrame(measureRaf);
      ro.disconnect();
      player.destroy();
      playerRef.current = null;
    };
  }, [film, mobileSet, setLoaderDone]);

  useEffect(() => {
    playerRef.current?.setMaxDpr(quality === "low" ? 1 : 1.5);
  }, [quality]);

  // ── Stills mode ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!useStills) return undefined;
    setLoaderDone();
    let raf = 0;
    let geo = measure();
    const update = () => {
      raf = 0;
      setStillAct(locate(window.scrollY, geo).act);
      applyHeroFade(window.scrollY, geo);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(() => {
      geo = measure();
      onScroll();
    });
    const main = document.getElementById("main");
    if (main) ro.observe(main);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [useStills, setLoaderDone]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] bg-ink" aria-hidden="true">
      {/* 100lvh: a phone's address bar sliding away must not resize the canvas.
          Faded out behind the hero (see heroFade). */}
      <div ref={layerRef} className="absolute inset-0">
        {useStills ? (
          ACTS.map((a, i) => (
            <Picture
              key={a.n}
              name={a.still}
              alt=""
              mobileCrop
              priority={i === 0}
              className="absolute inset-0 transition-opacity duration-700"
              imgClassName="h-full w-full object-cover object-[72%_50%] md:object-right"
              style={{ opacity: i === stillAct ? 1 : 0 }}
            />
          ))
        ) : (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ease-out"
          />
        )}
      </div>
      {/* Ink over the whole film, lighter in breathers. */}
      <div
        ref={dimRef}
        className="absolute inset-0 bg-ink/40 md:bg-[linear-gradient(90deg,rgb(11_18_32/0.9)_0%,rgb(11_18_32/0.72)_45%,rgb(11_18_32/0.45)_100%)]"
      />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/80 to-transparent" />
      {debug ? (
        <pre
          ref={debugRef}
          className="fixed bottom-3 left-3 z-[95] rounded bg-ink/90 p-3 font-mono text-[11px] leading-snug text-mep ring-1 ring-gridline"
        >
          {useStills ? `STILLS MODE
reason: ${stillsReason}
act ${stillAct + 1}` : manifest ? "FILM · starting…" : "loading manifest…"}
        </pre>
      ) : null}
    </div>
  );
}

export default ScrollFilm;
