import { ACTS, type FilmManifest, type FrameSet } from "./acts";

const pad = (n: number) => String(n).padStart(4, "0");

/**
 * Downloaded frames, still compressed (tens of KB each), shared by every
 * player instance for the whole visit: the home page unmounts while a case
 * study is open, and coming back must not download the film again.
 */
const blobs = new Map<string, Blob>();
const failures = new Map<string, number>();
const MAX_TRIES = 2;

type Frame = (ImageBitmap | HTMLImageElement) & { close?: () => void };

/** Off the main thread where possible; Safari before 15 gets a plain image. */
function decode(blob: Blob): Promise<Frame> {
  if ("createImageBitmap" in window) return createImageBitmap(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

export interface FilmOptions {
  mobile: boolean;
  /** Every 2nd frame only: weak connection or low-memory device. */
  lite: boolean;
  /** Called once, when the first real frame is on the canvas. */
  onFirstFrame?: () => void;
}

/**
 * Draws one WebP frame per scroll position onto a canvas (§5 "Why not a
 * plain video file"). Plain class, no React: scroll updates call `setTime()`
 * and the next animation frame paints — nothing re-renders.
 *
 * Two stages keep scrolling smooth:
 * 1. Download, coarse to fine: every 8th frame of the current act first, then
 *    the gaps, nearest to the current position first, so a fast scroll always
 *    has a nearby frame. The next act is only fetched coarsely until needed.
 * 2. Decode, off the main thread (`createImageBitmap`) and only for a small
 *    window around the current frame. Drawing is then a plain copy, and
 *    memory stays flat instead of growing with every frame seen.
 */
export class FramePlayer {
  private ctx: CanvasRenderingContext2D | null;
  private set: FrameSet;
  private bitmaps = new Map<number, Frame>();
  private decoding = new Set<number>();
  private fetching = new Set<number>();
  private index = 0;
  private direction = 1;
  private act = 0;
  private drawnIndex = -1;
  private raf = 0;
  private dead = false;
  private started = false;
  /** Only a light first pass until the page itself has finished loading. */
  private warm = false;
  private maxDpr = 1.5;
  private shown = false;
  private readonly window: number;
  private readonly maxFetch: number;

  constructor(
    private canvas: HTMLCanvasElement,
    private manifest: FilmManifest,
    private options: FilmOptions,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.set = options.mobile ? manifest.mobile : manifest.desktop;
    this.window = options.mobile ? 24 : 20;
    this.maxFetch = options.mobile ? 4 : 6;
    this.resize();
  }

  /** Begin downloading. Nothing is fetched before this is called. */
  start(): void {
    this.started = true;
    window.addEventListener("online", this.retry);
    this.fetchMore();
  }

  /** Back online: frames that failed while the connection was down get another go. */
  private retry = (): void => {
    failures.clear();
    this.fetchMore();
  };

  /** The page has loaded: fetch the in-between frames and the next act too. */
  warmUp(): void {
    this.warm = true;
    this.fetchMore();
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

  /** Nearest frame of `act` on this stride that still needs downloading. */
  private missing(act: number, stride: number): number {
    if (act < 0 || act >= ACTS.length) return -1;
    const [a, b] = this.range(act);
    let best = -1;
    let bestDistance = Infinity;
    for (let i = a; i <= b; i += stride) {
      const url = this.url(i);
      if (blobs.has(url) || this.fetching.has(i) || (failures.get(url) ?? 0) >= MAX_TRIES) continue;
      const d = Math.abs(i - this.index);
      if (d < bestDistance) {
        best = i;
        bestDistance = d;
      }
    }
    return best;
  }

  private nextDownload(): number {
    const finest = this.options.lite ? 2 : 1;
    const plan: [number, number][] = [[this.act, 8]];
    if (this.warm) {
      plan.push([this.act, 4], [this.act + 1, 8], [this.act, 2]);
      if (finest === 1) plan.push([this.act, 1]);
    }
    for (const [act, stride] of plan) {
      const i = this.missing(act, stride);
      if (i >= 0) return i;
    }
    return -1;
  }

  private fetchMore(): void {
    while (this.started && !this.dead && this.fetching.size < this.maxFetch) {
      const i = this.nextDownload();
      if (i < 0) return;
      const url = this.url(i);
      this.fetching.add(i);
      fetch(url, { priority: "low" } as RequestInit)
        .then((r) => {
          if (!r.ok || !r.headers.get("content-type")?.startsWith("image/")) throw new Error(String(r.status));
          return r.blob();
        })
        .then(
          (blob) => {
            blobs.set(url, blob);
          },
          () => {
            failures.set(url, (failures.get(url) ?? 0) + 1);
          },
        )
        .then(() => {
          this.fetching.delete(i);
          if (this.dead) return;
          this.decodeMore();
          this.fetchMore();
        });
    }
  }

  /** Downloaded frame closest to `i`, so there is always something to show. */
  private nearestDownloaded(i: number): number {
    const last = this.set.count - 1;
    for (let d = 0; d <= last; d += 1) {
      if (i - d >= 0 && blobs.has(this.url(i - d))) return i - d;
      if (i + d <= last && blobs.has(this.url(i + d))) return i + d;
    }
    return -1;
  }

  /** Decode the current frame first, then a few ahead in scroll direction. */
  private decodeMore(): void {
    if (this.dead) return;
    const want: number[] = [];
    const current = this.nearestDownloaded(this.index);
    if (current >= 0) want.push(current);
    const ahead = Math.round(this.window * 0.5);
    const behind = Math.round(this.window * 0.2);
    for (let d = 1; d <= ahead; d += 1) {
      want.push(this.index + d * this.direction);
      if (d <= behind) want.push(this.index - d * this.direction);
    }
    for (const i of want) {
      if (this.decoding.size >= 3) break;
      if (i < 0 || i >= this.set.count || this.bitmaps.has(i) || this.decoding.has(i)) continue;
      const blob = blobs.get(this.url(i));
      if (!blob) continue;
      this.decoding.add(i);
      decode(blob).then(
        (bitmap) => {
          this.decoding.delete(i);
          if (this.dead) {
            bitmap.close?.();
            return;
          }
          this.bitmaps.set(i, bitmap);
          this.evict();
          this.requestDraw();
          this.decodeMore();
        },
        () => {
          // Corrupt frame: forget it and never ask for it again.
          this.decoding.delete(i);
          blobs.delete(this.url(i));
          failures.set(this.url(i), MAX_TRIES);
        },
      );
    }
  }

  private evict(): void {
    if (this.bitmaps.size <= this.window) return;
    const far = Array.from(this.bitmaps.keys()).sort((a, b) => Math.abs(b - this.index) - Math.abs(a - this.index));
    for (const i of far.slice(0, this.bitmaps.size - this.window)) {
      this.bitmaps.get(i)?.close?.();
      this.bitmaps.delete(i);
    }
  }

  /** Show the frame for `t` seconds of film, inside act `act`. */
  setTime(t: number, act: number): void {
    const i = this.frameAt(t);
    if (i === this.index && act === this.act && this.drawnIndex >= 0) return;
    if (i !== this.index) this.direction = i > this.index ? 1 : -1;
    this.index = i;
    this.act = act;
    this.requestDraw();
    this.decodeMore();
    this.fetchMore();
  }

  /** Lower canvas resolution when frames are running slow (§8 frame budget). */
  setMaxDpr(max: number): void {
    if (max === this.maxDpr) return;
    this.maxDpr = max;
    this.resize();
  }

  /** For the ?debug readout. */
  stats(): { index: number; loaded: number; decoded: number; count: number; set: string } {
    let loaded = 0;
    for (let i = 0; i < this.set.count; i += 1) if (blobs.has(this.url(i))) loaded += 1;
    return {
      index: this.index,
      loaded,
      decoded: this.bitmaps.size,
      count: this.set.count,
      set: `${this.options.mobile ? "mobile 9:16" : "desktop 16:9"}${this.options.lite ? " lite" : ""}`,
    };
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.drawnIndex = -1;
    // Resizing clears a canvas: repaint now so it never flashes empty.
    this.draw();
  }

  private requestDraw(): void {
    if (this.raf || this.dead) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.draw();
    });
  }

  private draw(): void {
    let best = -1;
    for (const i of this.bitmaps.keys()) {
      if (best < 0 || Math.abs(i - this.index) < Math.abs(best - this.index)) best = i;
    }
    if (best < 0 || best === this.drawnIndex || !this.ctx) return;
    const img = this.bitmaps.get(best)!;
    this.drawnIndex = best;
    const { width: cw, height: ch } = this.canvas;
    const scale = Math.max(cw / img.width, ch / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    // Desktop frames keep the building in the right third: when the
    // viewport is narrower than 16:9, crop from the left, not the centre.
    const focusX = this.options.mobile ? 0.5 : 0.72;
    const dx = Math.min(0, Math.max(cw - dw, cw / 2 - dw * focusX));
    const dy = (ch - dh) / 2;
    this.ctx.drawImage(img, dx, dy, dw, dh);
    if (!this.shown) {
      // Canvas starts transparent (over the ink background) and fades in on
      // its first real frame instead of popping.
      this.shown = true;
      this.canvas.style.opacity = "1";
      this.options.onFirstFrame?.();
    }
  }

  destroy(): void {
    this.dead = true;
    window.removeEventListener("online", this.retry);
    cancelAnimationFrame(this.raf);
    this.bitmaps.forEach((b) => b.close?.());
    this.bitmaps.clear();
    // The compressed frames are kept on purpose for the next mount.
  }
}
