import { useSyncExternalStore, type ComponentPropsWithRef, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { announceSnap, scrollToHash } from "./smoothScroll";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A ~60 line History API router: two routes don't justify a dependency.
 * Navigations run inside the View Transitions API when it exists, so a
 * project card's image can morph into the case-study header (§8).
 */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

interface EntryState {
  /** Scroll position to restore when coming back to this entry. */
  y?: number;
  /** Path of the page this entry was opened from. */
  from?: string;
}

/**
 * True while Back/Forward is restoring a saved scroll position, so pages
 * don't also jump to their URL hash on mount (that used to override the
 * restore and drop you at the top of #projects).
 */
let restoring = false;
export const isRestoringScroll = () => restoring;

if (typeof window !== "undefined") {
  window.history.scrollRestoration = "manual";
  // Opening or reloading the home page always starts at the top. Section links
  // leave a hash in the address (/#contact), and a reload or an autocompleted
  // address would otherwise land on that section instead of the hero.
  if (window.location.hash && /^\/(index\.html)?$/.test(window.location.pathname)) {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }
  window.addEventListener("popstate", (e) => {
    const y = (e.state as EntryState | null)?.y;
    restoring = typeof y === "number";
    const restore = (pos: number) => {
      window.scrollTo(0, pos);
      // Film and other smoothed layers jump straight to the restored spot.
      announceSnap();
    };
    const apply = () => {
      // Render the page synchronously so its layout (pins included) exists
      // before the saved position is applied.
      flushSync(notify);
      if (typeof y === "number") {
        restore(y);
        // Once more after layout effects settle.
        requestAnimationFrame(() => {
          restore(y);
          window.setTimeout(() => {
            restore(y);
            restoring = false;
          }, 400);
        });
      } else if (window.location.hash) {
        requestAnimationFrame(() => scrollToHash(window.location.hash, true));
      }
    };
    // Cross-fade back (the case-study header shrinks into its card) instead
    // of the page snapping in.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reducedMotion()) doc.startViewTransition(apply);
    else apply();
  });
}

export function usePath(): string {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => window.location.pathname,
    () => "/",
  );
}


export function navigate(to: string): void {
  const url = new URL(to, window.location.href);
  if (url.pathname === window.location.pathname && url.hash) {
    history.pushState({}, "", url);
    scrollToHash(url.hash);
    return;
  }
  // Remember where we were so Back returns to the same spot.
  const from = window.location.pathname;
  history.replaceState({ ...(history.state ?? {}), y: window.scrollY }, "");

  const go = () => {
    history.pushState({ from } satisfies EntryState, "", url);
    flushSync(notify);
    if (url.hash) scrollToHash(url.hash, true);
    else window.scrollTo(0, 0);
  };

  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !reducedMotion()) doc.startViewTransition(go);
  else go();
}

/**
 * "Back to <page>": if we arrived from `path`, step back in history so the
 * saved scroll position is restored exactly; otherwise go to `fallback`.
 */
export function backTo(path: string, fallback: string): void {
  if ((history.state as EntryState | null)?.from === path) history.back();
  else navigate(fallback);
}

type LinkProps = ComponentPropsWithRef<"a"> & { to: string };

export function Link({ to, onClick, ...rest }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === "_blank"
    )
      return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...rest} />;
}
