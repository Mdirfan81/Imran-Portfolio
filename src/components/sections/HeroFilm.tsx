import { useEffect, useRef } from "react";

const SRC = "/media/hero-build.mp4";
const POSTER_START = "/media/hero-build-start.webp";
const POSTER_END = "/media/hero-build-end.webp";

/**
 * Hero build film: plays once on load, holds on its last frame, and replays
 * from the start whenever the hero scrolls back into view. Edges are masked
 * and the dark film background is blended away so it sits in the page.
 */
function HeroFilm({ active, animate }: { active: boolean; animate: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || !animate) return;
    if (active) {
      v.currentTime = 0;
      // Autoplay can still be refused (e.g. power-saving): the poster stays.
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [active, animate]);

  if (!animate) {
    return <img src={POSTER_END} alt="" className="hero-film" decoding="async" />;
  }

  return (
    <video
      ref={ref}
      className="hero-film"
      src={SRC}
      poster={POSTER_START}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
    />
  );
}

export default HeroFilm;
