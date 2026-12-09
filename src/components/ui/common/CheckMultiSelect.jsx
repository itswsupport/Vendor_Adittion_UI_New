"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Checkbox picker — one or many, kept to ONE LINE like every other field (same behaviour as
 * the AMS CheckMultiSelect, styled like VAS's SearchableSelect).
 *
 *   options   [{ value, label }]
 *   values    the chosen values
 *   onChange  (values) => void
 *   noun      names them in the summary: "All plants (17)"
 *
 * The box shows a summary ("1001, 1002, 1003 +4 more", or "All plants (17)") instead of a tag
 * per choice; the open list has a checkbox beside each option, a search box, and "All" after
 * the last option (ticks every one; unticking it clears them).
 */
export const summarise = (labels, total, noun = "items") => {
  if (!labels.length) return "";
  if (total > 1 && labels.length === total) return `All ${noun} (${total})`;
  const shown = labels.slice(0, 3).join(", ");
  return labels.length > 3 ? `${shown} +${labels.length - 3} more` : shown;
};

export default function CheckMultiSelect({
  options = [],
  values = [],
  onChange,
  noun = "items",
  placeholder = "Select…",
  disabled = false,
  showAll = true,
  selectedFirst = false, // list the ticked options at the top (as they were when the list opened)
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // The ticked values when the list was opened — kept while it is open, so ticking / unticking
  // does not make the options jump around.
  const [topValues, setTopValues] = useState(null);
  const boxRef = useRef(null);

  // Close on a click outside.
  useEffect(() => {
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const chosen = useMemo(() => new Set(values.map(String)), [values]);
  const picked = options.filter((o) => chosen.has(String(o.value)));
  const allPicked = options.length > 0 && picked.length === options.length;

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = term ? options.filter((o) => String(o.label).toLowerCase().includes(term)) : options;
    if (!selectedFirst || !topValues?.size) return list;
    return [...list.filter((o) => topValues.has(String(o.value))), ...list.filter((o) => !topValues.has(String(o.value)))];
  }, [options, search, selectedFirst, topValues]);

  const toggleOpen = () => {
    if (!open) setTopValues(new Set(values.map(String)));
    setOpen(!open);
  };

  const toggle = (value) => {
    const v = String(value);
    const next = chosen.has(v) ? values.filter((x) => String(x) !== v) : [...values, value];
    // Keep the options' own order, whatever order they were ticked in.
    const order = new Map(options.map((o, i) => [String(o.value), i]));
    onChange(next.slice().sort((a, b) => (order.get(String(a)) ?? 0) - (order.get(String(b)) ?? 0)));
  };

  const toggleAll = () => onChange(allPicked ? [] : options.map((o) => o.value));

  const summary = summarise(picked.map((o) => o.label), options.length, noun);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        className={`min-h-[38px] w-full border rounded px-2 py-1 flex items-center gap-1 text-sm text-left ${
          disabled ? "bg-gray-100 cursor-not-allowed opacity-70 border-gray-300" : "bg-white cursor-pointer"
        } ${!disabled && open ? "border-[#3482AE] ring-1 ring-[#3482AE]" : "border-gray-300"}`}
      >
        <span className={`flex-1 truncate ${summary ? "text-gray-800" : "text-gray-400"}`}>{summary || placeholder}</span>
        <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
      </button>

      {open && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg">
          <div className="p-1.5 border-b border-gray-100">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none focus:border-[#3482AE]"
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {shown.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-400">No results found</div>
            ) : (
              shown.map((o) => {
                const isOn = chosen.has(String(o.value));
                // Plain black text (only the tick shows the choice). Inline colour: the global
                // `label { color: #3482AE }` in globals.css would otherwise turn every option blue.
                return (
                  <label
                    key={o.value}
                    style={{ color: "#000" }}
                    className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-gray-100"
                  >
                    <input
                      type="checkbox"
                      checked={isOn}
                      onChange={() => toggle(o.value)}
                      className="h-3.5 w-3.5 accent-[#3482AE]"
                    />
                    {o.label}
                  </label>
                );
              })
            )}
            {showAll && options.length > 1 && !search.trim() && (
              <label style={{ color: "#000" }} className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer border-t border-gray-200 hover:bg-gray-100">
                <input type="checkbox" checked={allPicked} onChange={toggleAll} className="h-3.5 w-3.5 accent-[#3482AE]" />
                All
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
