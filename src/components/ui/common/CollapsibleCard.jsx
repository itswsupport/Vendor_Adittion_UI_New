"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { CARD_CLASS, BAR_CLASS, BAR_COLOR } from "./SectionCard";

// SectionCard's card and title bar (same size, padding and spacing) with a +/- toggle on the
// right. Click "-" to collapse (reduce) the card body, click "+" to expand it again.
export default function CollapsibleCard({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={CARD_CLASS}>
      {/* Section heading: normal weight (no bold), as asked for the view-page sections. */}
      <div className={`${BAR_CLASS} !font-normal`} style={{ backgroundColor: BAR_COLOR }}>
        <span>{title}</span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Collapse" : "Expand"}
          className="ml-2 flex items-center justify-center w-6 h-6 rounded border border-white/70 hover:bg-white/20"
        >
          {open ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>
      {open && children}
    </div>
  );
}
