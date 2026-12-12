import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Full-screen shell for the 3D viewer: Esc or Close dismisses it, the page
 * behind stops scrolling, and focus returns to whatever opened it.
 */
function ViewerModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — 3D model`}
      className="fixed inset-0 z-[95] flex flex-col bg-ink/95 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b border-gridline p-3">
        <p className="label truncate text-steel">
          <span className="text-blueprint">3D model</span> · {title}
        </p>
        <button ref={closeBtn} type="button" className="btn btn-ghost !min-h-[36px] shrink-0 !px-3 !py-1" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>,
    document.body,
  );
}

export default ViewerModal;
