import { useLayoutEffect, useRef, type ReactNode, type Ref } from "react";

type Tag = "div" | "ul" | "ol" | "dl" | "li" | "h1" | "h2" | "h3";

/**
 * Cards / images: fade and rise 32 px when 20% visible, once (§8).
 * The hidden state is added from JS, so content is readable without it.
 */
export function Reveal({
  children,
  as = "div",
  className = "",
  stagger = 0.08,
  childSelector,
}: {
  children: ReactNode;
  as?: Tag;
  className?: string;
  /** Seconds between direct children. 0 = reveal the wrapper as one block. */
  stagger?: number;
  childSelector?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  // One concrete tag for JSX typing; the union widens every prop to never.
  const El = as as "div";

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const targets: HTMLElement[] =
      stagger > 0
        ? Array.from(childSelector ? node.querySelectorAll<HTMLElement>(childSelector) : (node.children as HTMLCollectionOf<HTMLElement>))
        : [node];
    targets.forEach((t, i) => {
      t.classList.add("reveal");
      t.style.transitionDelay = stagger > 0 ? `${Math.min(i, 8) * stagger}s` : "";
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          (e.target as HTMLElement).classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.2 },
    );
    targets.forEach((t) => io.observe(t));
    return () => {
      io.disconnect();
      targets.forEach((t) => {
        t.classList.remove("reveal", "is-in");
        t.style.transitionDelay = "";
      });
    };
  }, [stagger, childSelector]);

  return (
    <El ref={ref as Ref<HTMLDivElement>} className={className}>
      {children}
    </El>
  );
}

/**
 * Section headings: lines rise 24 px and fade in, staggered 0.08 s (§8).
 * Lines are authored explicitly so the break points are designed, not
 * left to the browser.
 */
export function SplitHeading({
  lines,
  as = "h2",
  className = "",
  id,
}: {
  lines: string[];
  as?: Tag;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const El = as as "h2";
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    node.classList.add("split-ready");
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        node.classList.add("is-in");
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      node.classList.remove("split-ready", "is-in");
    };
  }, []);

  return (
    <El ref={ref as Ref<HTMLHeadingElement>} id={id} className={className} aria-label={lines.join(" ")}>
      {lines.map((line, i) => (
        <span key={line} className="split-line" aria-hidden="true">
          <span style={{ transitionDelay: `${i * 0.08}s` }}>{line}</span>
        </span>
      ))}
    </El>
  );
}

/** Mono section number + label, e.g. "02 — PROCESS". */
export function Eyebrow({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="label flex items-center gap-3 text-blueprint">
      <span>{index}</span>
      <span className="h-px w-8 bg-gridline" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
