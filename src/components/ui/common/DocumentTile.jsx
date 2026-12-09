"use client";

import { Eye, Download } from "lucide-react";
import { getAttachmentUrl } from "@/services/vendorRequestService";

// Shows one vendor-request attachment with View / Download buttons.
// Files are served by GET download/file?id=<vendorId>&file_name=<name>.
export default function DocumentTile({ label, vendorId, filePath }) {
  const fileName = filePath ? String(filePath).replace(/^.*[\\/]/, "") : "";
  // The backend stores "Null" (the string) when no file was attached.
  const hasAttachment = !!fileName && fileName !== "Null";
  // Built at click time: the link carries the CURRENT session token (it is renewed on every call).
  const linkNow = () => getAttachmentUrl(vendorId, filePath);

  const handleDownload = async () => {
    try {
      const res = await fetch(linkNow());
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) { console.error("Download failed:", err); }
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
      {hasAttachment ? (
        <div className="flex items-center gap-2 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1.5">
          <span className="flex-1 truncate text-gray-700" title={fileName}>{fileName}</span>
          <button
            type="button"
            title="View"
            onClick={() => window.open(linkNow(), "_blank")}
            className="p-1 text-[#3482AE] hover:bg-[#3482AE] hover:text-white rounded"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Download"
            onClick={handleDownload}
            className="p-1 text-green-600 hover:bg-green-600 hover:text-white rounded"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <span className="text-sm text-gray-400">NA</span>
      )}
    </div>
  );
}
