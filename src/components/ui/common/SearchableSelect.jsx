"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown } from "lucide-react";

export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = "Search & select...",
  isMulti = false,
  isClearable = true,
  disabled = false,
  height = null, // optional fixed height in px (e.g. 32 for a compact filter row); default 38px min
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const term = search.toLowerCase();
    return options.filter(opt => opt.label.toLowerCase().includes(term));
  }, [options, search]);

  // Multi-select
  const selectedValues = isMulti ? (Array.isArray(value) ? value : []) : [];
  const selectedLabels = isMulti
    ? options.filter(opt => selectedValues.includes(opt.value))
    : [];

  // Single select
  const singleSelected = !isMulti ? options.find(opt => opt.value === value) : null;

  const handleSelect = (opt) => {
    if (isMulti) {
      const exists = selectedValues.includes(opt.value);
      const newVal = exists
        ? selectedValues.filter(v => v !== opt.value)
        : [...selectedValues, opt.value];
      onChange(newVal);
    } else {
      onChange(opt.value);
      setIsOpen(false);
      setSearch("");
    }
  };

  const handleRemove = (val, e) => {
    e.stopPropagation();
    if (isMulti) {
      onChange(selectedValues.filter(v => v !== val));
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange(isMulti ? [] : "");
    setSearch("");
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        onClick={() => { if (disabled) return; setIsOpen(true); setTimeout(() => inputRef.current?.focus(), 0); }}
        style={height ? { height, minHeight: height, paddingTop: 0, paddingBottom: 0 } : undefined}
        className={`${height ? "" : "min-h-[38px] py-1"} w-full border rounded px-2 flex flex-wrap items-center gap-1 text-sm ${disabled ? "bg-gray-100 cursor-not-allowed opacity-70 border-gray-300" : "cursor-text"} ${!disabled && isOpen ? "border-[#3482AE] ring-1 ring-[#3482AE]" : "border-gray-300"}`}
      >
        {isMulti && selectedLabels.map(opt => (
          <span key={opt.value} className="bg-[#e0f0fa] text-[#3482AE] font-semibold text-xs px-2 py-0.5 rounded flex items-center gap-1">
            {opt.label}
            <button type="button" onClick={(e) => handleRemove(opt.value, e)} className="text-[#3482AE] hover:text-red-500 font-bold">&times;</button>
          </span>
        ))}
        {!isMulti && singleSelected && !isOpen && (
          <span className="text-sm text-gray-800">{singleSelected.label}</span>
        )}
        {isOpen ? (
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isMulti && selectedLabels.length > 0 ? "" : placeholder}
            className="flex-1 min-w-[80px] outline-none border-none text-sm bg-transparent"
          />
        ) : (
          !singleSelected && selectedLabels.length === 0 && (
            <span className="text-gray-400 text-sm">{placeholder}</span>
          )
        )}
        <div className="ml-auto flex items-center gap-1">
          {isClearable && isMulti && !disabled && selectedLabels.length > 0 && (
            <button type="button" onClick={handleClear} className="text-gray-400 hover:text-red-500 text-sm font-bold px-1">&times;</button>
          )}
          <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-400">No results found</div>
          ) : (
            filtered.slice(0, 100).map(opt => {
              const isSelected = isMulti ? selectedValues.includes(opt.value) : opt.value === value;
              return (
                <div
                  key={opt.value}
                  onClick={() => handleSelect(opt)}
                  className={`px-3 py-2 text-sm cursor-pointer ${isSelected ? "bg-[#e0f0fa] text-[#3482AE] font-semibold" : "hover:bg-gray-100"}`}
                >
                  {opt.label}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
