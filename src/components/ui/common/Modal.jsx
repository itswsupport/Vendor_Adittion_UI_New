"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/**
 * A dialog over the page, used by every Admin Setting master's ADD / EDIT form (same look as
 * the AMS masters). Closes on ×, Escape or a backdrop click; clicks inside the panel never
 * reach the backdrop. Body scroll is locked while open.
 *
 * @param open      whether it is showing
 * @param title     the heading in the coloured bar
 * @param barColor  that bar's colour
 * @param onClose   called by ×, Escape and the backdrop
 */
export default function Modal({ open, title, barColor = "#3482AE", onClose, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] overflow-y-auto bg-black/50 backdrop-blur-lg"
      onClick={onClose}
      role="presentation"
    >
      <div className="flex min-h-full items-start justify-center px-3 py-6 sm:px-8 sm:py-8">
        <div
          className="my-auto w-full max-w-5xl rounded-[3px] bg-white shadow-xl"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="flex items-center justify-between gap-2 rounded-t-[3px] px-3 py-2"
            style={{ backgroundColor: barColor }}
          >
            <h3 className="min-w-0 break-words font-semibold uppercase text-white" style={{ fontSize: "12px" }}>
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="shrink-0 rounded-[3px] p-1 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
