import { ACTS, type FilmManifest, type FrameSet } from "./acts";

const pad = (n: number) => String(n).padStart(4, "0");

/**
 * Decoded frames shared by every player instance for the whole visit. The
 * home page unmounts while a case study is open; without this cache, coming
 * back re-downloaded and re-decoded hundreds of frames (the "pop" and lag).
 */
const cache = new Map<string, HTMLImageElement>();
const inflight = new Map<string, Promise<HTMLImageElement | undefined>>();

/**
 * Draws one WebP frame per scroll position onto a canvas (§5 "Why not a
 * plain video file"). Plain class, no React: scroll updates call
 * `setTime()` and the next animation frame paints — nothing re-renders.
 *
 * Loading is per act (§6): an act's frames are fetched coarse-to-fine (every
 * 8th frame first, then the gaps), so a fast scroll always has a nearby frame
 * to show. Until any frame of the act exists, the act's poster still is drawn.
 */
export class FramePlayer {
  private ctx: CanvasRenderingContext2D;
  private set: FrameSet;
  private frames: (HTMLImageElement | undefined)[];
  private posters = new Map<number, HTMLImageElement>();
  private requested = new Set<number>();
  private index = 0;
  private act = 0;
  private drawn: HTMLImageElement | undefined;
  private raf = 0;
  private dead = false;
  private dpr = 1;
  private maxDpr = 1.5;
  private loaded = 0;
  private shown = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private manifest: FilmManifest,
    private mobile: boolean,
    private onActProgress?: (act: number, progress: number) => void,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.set = mobile ? manifest.mobile : manifest.desktop;
    this.frames = new Array(this.set.count);
    this.resize();
  }

  /** Frame index for a time in the source film. */
  private frameAt(t: number): number {
    const i = Math.round((t * this.manifest.fps) / this.set.step);
    return Math.max(0, Math.min(this.set.count - 1, i));
  }

  private range(act: number): [number, number] {
    const a = ACTS[act];
    return [this.frameAt(a.t0), this.frameAt(a.t1)];
  }

  private url(i: number): string {
    return `${this.set.dir}/${pad(i + 1)}.webp`;
  }

  private load(src: string): Promise<HTMLImageElement | undefined> {
    const hit = cache.get(src);
    if (hit) return Promise.resolve(hit);
    const pending = inflight.get(src);
    if (pending) return pending;
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    const p = img.decode().then(
      () => {
        cache.set(src, img);
        inflight.delete(src);
        return img;
      },
      () => {
        inflight.delete(src);
        return undefined;
      },
    );
    inflight.set(src, p);
    return p;
  }

  private posterUrl(act: number): string {
    return `/media/${ACTS[act].poster}_${this.mobile ? "m" : "1920"}.webp`;
  }

  private loadPoster(act: number): void {
    if (this.posters.has(act)) return;
    const cached = cache.get(this.posterUrl(act));
    if (cached) {
      this.posters.set(act, cached);
      return;
    }
    void this.load(this.posterUrl(act)).then((img) => {
      if (!img || this.dead) return;
      this.posters.set(act, img);
      this.requestDraw();
    });
  }

  /** Fetch every frame of an act. Safe to call repeatedly. */
  loadAct(act: number): void {
    if (act < 0 || act >= ACTS.length || this.requested.has(act) || this.dead) return;
    this.requested.add(act);
    this.loadPoster(act);

    const [a, b] = this.range(act);
    // Frames decoded on an earlier visit are available immediately.
    for (let i = a; i <= b; i += 1) {
      const hit = cache.get(this.url(i));
      if (hit && !this.frames[i]) {
        this.frames[i] = hit;
        this.loaded += 1;
      }
    }
    const queue: number[] = [];
    for (let i = a; i <= b; i += 8) queue.push(i);
    for (let i = a; i <= b; i += 1) if ((i - a) % 8 !== 0) queue.push(i);
    const total = queue.length;
    let done = 0;

    const worker = async () => {
      while (queue.length && !this.dead) {
        const i = queue.shift()!;
        if (!this.frames[i]) {
          const img = await this.load(this.url(i));
          if (this.dead) return;
          if (img) {
            this.frames[i] = img;
            this.loaded += 1;
          }
          if (this.act === act && Math.abs(i - this.index) < 12) this.requestDraw();
        }
        done += 1;
        this.onActProgress?.(act, done / total);
      }
    };
    for (let w = 0; w < 6; w += 1) void worker();
  }

  /** Show the frame for `t` seconds of film, inside act `act`. */
  setTime(t: number, act: number): void {
    const i = this.frameAt(t);
    if (i === this.index && act === this.act && this.drawn) return;
    this.index = i;
    this.act = act;
    // First paint happens synchronously so the page never shows an empty
    // canvas when frames are already cached; later paints wait for rAF.
    if (!this.drawn) this.draw();
    else this.requestDraw();
  }

  /** Lower canvas resolution when frames are running slow (§8 frame budget). */
  setMaxDpr(max: number): void {
    if (max === this.maxDpr) return;
    this.maxDpr = max;
    this.resize();
  }

  /** For the ?debug readout. */
  stats(): { index: number; loaded: number; count: number; set: string } {
    return { index: this.index, loaded: this.loaded, count: this.set.count, set: this.mobile ? "mobile 9:16" : "desktop 16:9" };
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    const w = Math.round(this.canvas.clientWidth * this.dpr);
    const h = Math.round(this.canvas.clientHeight * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.drawn = undefined;
    this.requestDraw();
  }

  private requestDraw(): void {
    if (this.raf || this.dead) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.draw();
    });
  }

  private pick(): HTMLImageElement | undefined {
    if (this.frames[this.index]) return this.frames[this.index];
    const [a, b] = this.range(this.act);
    for (let d = 1; d <= b - a; d += 1) {
      const lo = this.index - d;
      const hi = this.index + d;
      if (lo >= a && this.frames[lo]) return this.frames[lo];
      if (hi <= b && this.frames[hi]) return this.frames[hi];
    }
    return this.posters.get(this.act);
  }

  private draw(): void {
    const img = this.pick();
    if (!img || img === this.drawn) return;
    this.drawn = img;
    const { width: cw, height: ch } = this.canvas;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    // Desktop frames keep the building in the right third: when the
    // viewport is narrower than 16:9, crop from the left, not the centre.
    const focusX = this.mobile ? 0.5 : 0.72;
    const dx = Math.min(0, Math.max(cw - dw, cw / 2 - dw * focusX));
    const dy = (ch - dh) / 2;
    this.ctx.drawImage(img, dx, dy, dw, dh);
    if (!this.shown) {
      // Canvas starts transparent (over the ink background) and fades in on
      // its first real frame instead of popping.
      this.shown = true;
      this.canvas.style.opacity = "1";
    }
  }

  destroy(): void {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    // The shared cache is kept on purpose for the next mount.
    this.frames = [];
    this.posters.clear();
  }
}
