/**
 * Frame budget guard (§8): when more than half of the frames drawn while
 * scrolling take longer than `budgetMs`, call `onSlow` once; the film then
 * renders at a lower resolution and tilt turns off. Only runs during a
 * scroll, so a page at rest costs no CPU or battery.
 */
export function watchFrameBudget(onSlow: () => void, budgetMs = 24, sample = 120): () => void {
  let raf = 0;
  let last = 0;
  let lastScroll = 0;
  let frames = 0;
  let slow = 0;
  const startedAt = performance.now();

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener("scroll", onScroll);
  };
  const tick = (now: number) => {
    const dt = last ? now - last : 0;
    last = now;
    // Anything over half a second is a hidden tab, not a slow frame.
    if (dt > 0 && dt < 500) {
      frames += 1;
      if (dt > budgetMs) slow += 1;
      if (frames >= sample) {
        if (slow > frames / 2) {
          stop();
          onSlow();
          return;
        }
        frames = slow = 0;
      }
    }
    if (now - lastScroll < 200) raf = requestAnimationFrame(tick);
    else raf = last = 0;
  };
  const onScroll = () => {
    lastScroll = performance.now();
    // The first seconds after load are never representative.
    if (!raf && lastScroll - startedAt > 3000) raf = requestAnimationFrame(tick);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return stop;
}
