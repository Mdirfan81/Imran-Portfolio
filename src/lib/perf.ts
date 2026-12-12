/**
 * Frame budget guard (§8): if frame time stays above 24 ms for 2 seconds,
 * call `onSlow` once — the app drops to the mobile frame set and turns off
 * tilt. Ignores hidden tabs and the first seconds after load.
 */
export function watchFrameBudget(onSlow: () => void, budgetMs = 24, windowMs = 2000): () => void {
  let raf = 0;
  let last = 0;
  let slowSince = 0;
  const startedAt = performance.now();

  const tick = (now: number) => {
    if (last && !document.hidden && now - startedAt > 3000) {
      const dt = now - last;
      if (dt > budgetMs && dt < 500) {
        if (!slowSince) slowSince = now;
        else if (now - slowSince > windowMs) {
          onSlow();
          return;
        }
      } else if (dt <= budgetMs) {
        slowSince = 0;
      }
    }
    last = now;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
