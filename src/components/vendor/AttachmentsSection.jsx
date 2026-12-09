import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import DocumentTile from "@/components/ui/common/DocumentTile";
import { ATTACHMENTS, hasFile } from "@/lib/vendorFields";

/** "3. ATTACHMENT" — read-only; only attachments that were actually uploaded are listed. */
export default function AttachmentsSection({ vendor }) {
  const v = vendor || {};
  const present = ATTACHMENTS.filter((a) => hasFile(v[a.field]));
  return (
    <CollapsibleCard title="3. ATTACHMENT">
      <div className="p-3">
        {present.length === 0 ? (
          <p className="text-sm text-gray-500">No attachments.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {present.map((a) => (
              <DocumentTile key={a.field} label={a.label.toUpperCase()} vendorId={v.id} filePath={v[a.field]} />
            ))}
          </div>
        )}
      </div>
    </CollapsibleCard>
  );
}
