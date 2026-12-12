import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
export const useIsMobile = () => useMediaQuery("(max-width: 767px)");
export const useIsDesktop = () => useMediaQuery("(min-width: 1280px)");
/** Desktop pointer: custom cursor, tilt, smooth wheel. Disabled on touch. */
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");

interface NetworkInformation {
  type?: string;
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Save-data or 2G → stills instead of the frame sequence (§6).
 * "3g" is deliberately not included: Chrome's estimate reports 3g on plenty
 * of ordinary Wi-Fi and hotspot connections, which silently turned the film
 * off for people who could play it fine.
 */
export function isSlowConnection(): boolean {
  const c = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (!c) return false;
  return Boolean(c.saveData) || ["slow-2g", "2g"].includes(c.effectiveType ?? "");
}

/** Mobile data or little memory → the film plays with every second frame. */
export function isLiteDevice(): boolean {
  const nav = navigator as Navigator & { connection?: NetworkInformation; deviceMemory?: number };
  return nav.connection?.type === "cellular" || nav.connection?.effectiveType === "3g" || (nav.deviceMemory ?? 8) <= 2;
}

let webgl: boolean | undefined;
/** Probed once per visit: every probe opens a context, and browsers cap those. */
export function hasWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      webgl = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

/** True once the element has been `threshold` visible. Never resets. */
export function useInViewOnce<T extends Element>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, seen]);
  return [ref, seen] as const;
}

/** Live visibility, for pausing WebGL off-screen. */
export function useInView<T extends Element>(rootMargin = "0px") {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

export function useHead(title: string, description: string, jsonLd?: object) {
  useEffect(() => {
    document.title = title;
    const set = (sel: string, attr: string, value: string) => {
      document.querySelector(sel)?.setAttribute(attr, value);
    };
    set('meta[name="description"]', "content", description);
    set('meta[property="og:title"]', "content", title);
    set('meta[property="og:description"]', "content", description);
    set('meta[property="og:url"]', "content", window.location.href);
    set('link[rel="canonical"]', "href", window.location.origin + window.location.pathname);

    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.route = "true";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => script?.remove();
  }, [title, description, jsonLd]);
}
