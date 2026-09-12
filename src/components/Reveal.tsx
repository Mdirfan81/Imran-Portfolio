import { useLayoutEffect, useRef, type ReactNode } from "react";

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds between each direct child. 0 reveals the wrapper as one block. */
  stagger?: number;
  /** Wrapper element, so list semantics survive the animation wrapper. */
  as?: "div" | "ul" | "ol" | "dl";
}

/**
 * Scroll-triggered entrance for DOM content.
 *
 * The hidden state is applied from JS, never from the stylesheet, so content
 * stays readable if the observer never runs.
 */
function Reveal({
  children,
  className = "",
  stagger = 0.08,
  as = "div",
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  // Cast to one concrete tag: the union widens every prop to `never` in JSX.
  const Tag = as as "div";

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const targets =
      stagger > 0 ? (Array.from(node.children) as HTMLElement[]) : [node];

    targets.forEach((target, index) => {
      target.classList.add("reveal-item");
      if (stagger > 0) target.style.transitionDelay = `${index * stagger}s`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        targets.forEach((target) => target.classList.add("is-revealed"));
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      targets.forEach((target) => {
        target.classList.remove("reveal-item", "is-revealed");
        target.style.transitionDelay = "";
      });
    };
  }, [stagger]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      className={className}
    >
      {children}
    </Tag>
  );
}

export default Reveal;
