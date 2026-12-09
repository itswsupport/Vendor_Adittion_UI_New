"use client";

// Small form building blocks for the vendor request forms.
import { useMemo } from "react";
import { FileText } from "lucide-react";
import Label from "@/components/ui/common/Label";
import { fileNameOf, hasFile, MAX_FILE_MB } from "@/lib/vendorFields";
import { getAttachmentUrl } from "@/services/vendorRequestService";

export const inputClass = (error) =>
  `w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 disabled:bg-gray-100 ${
    error ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:border-[#3482AE] focus:ring-[#3482AE]"
  }`;

export function FieldError({ message }) {
  return message ? <p className="text-xs text-red-600 mt-1">{message}</p> : null;
}

/** Labelled wrapper: <Field label required error>{input}</Field> */
export function Field({ label, required, error, children, className = "" }) {
  return (
    <div className={className}>
      <Label required={required}>{label}</Label>
      {children}
      <FieldError message={error} />
    </div>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

/**
 * GST R1 / GST 3B month picker. Value format is "MonthName,YYYY" (e.g. "November,2026"),
 * exactly what the JSP's jQuery-UI datepicker (dateFormat 'MM,yy', minDate '-4M') saved.
 * Offers the 4 months before the current one through 12 months ahead; an existing value
 * outside that range (an old request) is kept as an option.
 */
export function GstMonthSelect({ value, onChange, error, id }) {
  const options = useMemo(() => {
    const now = new Date();
    const list = [];
    for (let i = -4; i <= 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      list.push(`${MONTHS[d.getMonth()]},${d.getFullYear()}`);
    }
    if (value && !list.includes(value)) list.unshift(value);
    return list;
  }, [value]);

  return (
    <select id={id} value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClass(error)}>
      <option value="">Select Month</option>
      {options.map((m) => <option key={m} value={m}>{m.replace(",", ", ")}</option>)}
    </select>
  );
}

/**
 * One attachment input. In edit mode `existingPath` shows the file already on the server
 * (click to open); choosing a new file replaces it.
 */
export function FileField({ attachment, file, onChange, error, required, existingPath, vendorId }) {
  return (
    <Field label={attachment.label} required={required} error={error}>
      {hasFile(existingPath) && (
        <a
          href="#"
          // Built at click time so the link carries the current session token.
          onClick={(e) => { e.preventDefault(); window.open(getAttachmentUrl(vendorId, existingPath), "_blank", "noopener"); }}
          className="flex items-center gap-1 text-xs text-[#3482AE] hover:underline mb-1 truncate"
          title={fileNameOf(existingPath)}
        >
          <FileText className="w-4 h-4 shrink-0" /> {fileNameOf(existingPath)}
        </a>
      )}
      <input
        type="file"
        accept={attachment.accept}
        onChange={(e) => onChange(e.target.files?.[0] || null)}
        className={`${inputClass(error)} file:mr-3 file:py-1 file:px-3 file:border-0 file:rounded file:bg-[#3482AE] file:text-white file:text-xs file:cursor-pointer`}
      />
      {file && <p className="text-xs text-gray-500 mt-1">{file.name} ({(file.size / 1024).toFixed(0)} KB)</p>}
      {!file && <p className="text-[11px] text-gray-400 mt-1">Max {MAX_FILE_MB} MB</p>}
    </Field>
  );
}
