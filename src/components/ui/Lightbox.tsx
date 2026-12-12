import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import type { GalleryItem } from "../../content";

/**
 * Drawing viewer with deep zoom and pan (§4 drawings gallery). Wheel, pinch
 * or +/- buttons zoom toward the pointer; drag pans. Transform only.
 */
function Lightbox({ items, index, onClose, onIndex }: { items: GalleryItem[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const item = items[index];
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => setView({ s: 1, x: 0, y: 0 }), [index]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % items.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + items.length) % items.length);
      if (e.key === "+" || e.key === "=") zoomBy(1.4);
      if (e.key === "-") zoomBy(1 / 1.4);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, items.length]);

  const zoomAt = (factor: number, cx: number, cy: number) => {
    setView((v) => {
      const s = Math.min(8, Math.max(1, v.s * factor));
      const k = s / v.s;
      if (s === 1) return { s: 1, x: 0, y: 0 };
      return { s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  };
  const zoomBy = (factor: number) => zoomAt(factor, 0, 0);

  const local = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
  };

  const onWheel = (e: WheelEvent) => {
    const p = local(e.clientX, e.clientY);
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y);
  };

  const onDown = (e: PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s };
    }
  };
  const onMove = (e: PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = Array.from(pointers.current.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const target = Math.min(8, Math.max(1, (pinch.current.s * d) / pinch.current.d));
      const mid = local((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomAt(target / view.s, mid.x, mid.y);
    } else if (view.s > 1) {
      setView((v) => ({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }));
    }
  };
  const onUp = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  return (
    <div data-lenis-prevent role="dialog" aria-modal="true" aria-label={item.caption} className="fixed inset-0 z-[90] flex flex-col bg-ink/95 backdrop-blur">
      <div className="flex items-center justify-between gap-3 border-b border-gridline p-3">
        <p className="label truncate text-steel">
          {index + 1} / {items.length} · {item.caption}
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn btn-ghost !min-h-[36px] !px-3 !py-1" onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom out">
            −
          </button>
          <button type="button" className="btn btn-ghost !min-h-[36px] !px-3 !py-1" onClick={() => zoomBy(1.4)} aria-label="Zoom in">
            +
          </button>
          <button ref={closeBtn} type="button" className="btn btn-ghost !min-h-[36px] !px-3 !py-1" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <div
        ref={stage}
        className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden p-4 select-none"
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => {
          const p = local(e.clientX, e.clientY);
          zoomAt(view.s > 1 ? 1 / view.s : 2.5, p.x, p.y);
        }}
      >
        <div
          className={item.kind === "drawing" || item.kind === "table" ? "sheet-tile p-3" : ""}
          style={{
            // A 2D transform lets the browser redraw a vector (SVG) sharp at every zoom level.
            transform: item.url
              ? `translate(${view.x}px, ${view.y}px) scale(${view.s})`
              : `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`,
            cursor: view.s > 1 ? "grab" : "zoom-in",
          }}
        >
          <picture>
            {item.url ? null : <source type="image/avif" srcSet={`/media/${item.src}_1600.avif`} />}
            <img
              src={item.url ?? `/media/${item.src}_1600.webp`}
              alt={item.caption}
              width={item.width}
              height={item.height}
              draggable={false}
              className="max-h-[78vh] w-auto max-w-[92vw] object-contain"
            />
          </picture>
        </div>
      </div>
      {items.length > 1 ? (
        <div className="flex justify-center gap-2 border-t border-gridline p-3">
          <button type="button" className="btn btn-ghost" onClick={() => onIndex((index - 1 + items.length) % items.length)}>
            ← Prev
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => onIndex((index + 1) % items.length)}>
            Next →
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default Lightbox;
