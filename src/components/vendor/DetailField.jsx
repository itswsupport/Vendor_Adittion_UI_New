// One read-only "LABEL : value" box, styled like the JSP's .divStyle spans.
export default function DetailField({ label, value, className = "" }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-[#3482AE] uppercase mb-1">{label}</label>
      <div className="bg-[#E6F2FF] border border-[#cbeefa] rounded-sm px-2 py-1.5 text-sm min-h-[32px] break-words whitespace-pre-wrap">
        {empty ? <span className="text-gray-400">-</span> : value}
      </div>
    </div>
  );
}
