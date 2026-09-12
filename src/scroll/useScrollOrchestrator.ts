import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SECTIONS } from "../config/sections";
import { applySection, sceneState, useUIStore } from "../store/sceneState";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollOrchestratorOptions {
  /** Selector for the element that spans the full scrollable height. */
  trigger?: string;
  /** ScrollTrigger scrub smoothing, in seconds. */
  scrub?: number;
  /** Disabled scrubbing + instant keyframe snapping. */
  reducedMotion?: boolean;
}

/**
 * Builds one scrubbed master timeline across the whole document.
 *
 * Everything it animates lives on `sceneState` — a plain object outside React.
 * ScrollTrigger therefore never touches the component tree while scrolling;
 * the only React update is `setActiveIndex`, fired once per section boundary.
 */
export default function useScrollOrchestrator(
  options: ScrollOrchestratorOptions = {},
): void {
  const {
    trigger = "#scroll-track",
    scrub = 0.8,
    reducedMotion = false,
  } = options;
  const setActiveIndex = useUIStore((state) => state.setActiveIndex);

  useLayoutEffect(() => {
    applySection(0);

    const ctx = gsap.context(() => {
      // ── Section boundary detection (discrete, cheap, React-facing) ──
      SECTIONS.forEach((section, index) => {
        ScrollTrigger.create({
          trigger: `#section-${section.id}`,
          start: "top 60%",
          end: "bottom 40%",
          onToggle: ({ isActive }) => {
            if (!isActive) return;
            setActiveIndex(index);
            if (reducedMotion) applySection(index);
          },
        });
      });

      if (reducedMotion) return;

      // ── Master scrubbed timeline (continuous, React-free) ──
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger,
          start: "top top",
          end: "bottom bottom",
          scrub,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            sceneState.progress = self.progress;
          },
        },
      });

      SECTIONS.forEach((section, index) => {
        if (index === 0) return;
        const at = index - 1;
        const { position, target, fov } = section.camera;
        const ease = section.ease;

        timeline
          .to(
            sceneState.camera,
            {
              px: position[0],
              py: position[1],
              pz: position[2],
              tx: target[0],
              ty: target[1],
              tz: target[2],
              fov,
              duration: 1,
              ease,
            },
            at,
          )
          .to(
            sceneState.layers,
            {
              foundation: section.layers.foundation,
              columns: section.layers.columns,
              beams: section.layers.beams,
              slabs: section.layers.slabs,
              duration: 1,
              // Layers dissolve slightly ahead of the camera so the reveal
              // reads as intentional rather than as a render pop.
              ease: "power1.inOut",
            },
            at,
          )
          .fromTo(
            sceneState,
            { cutHeight: section.cutFrom ?? SECTIONS[index - 1].cutHeight },
            {
              cutHeight: section.cutHeight,
              duration: 1,
              ease: "none",
              immediateRender: false,
            },
            at,
          );
      });
    });

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      ctx.revert();
    };
  }, [trigger, scrub, reducedMotion, setActiveIndex]);
}
