"use client";

// Temporary placeholder used while a JSP page is being converted.
// Delete this component once every page is converted.
import PageTitle from "@/components/ui/common/PageTitle";

export default function ConversionPending({ title, source }) {
  return (
    <div>
      <PageTitle title={title} showBack={false} />
      <div className="bg-white rounded shadow p-8 text-center">
        <p className="text-[#3482AE] font-semibold">This page is not converted yet.</p>
        <p className="text-sm text-gray-500 mt-2">
          Source JSP: <code className="bg-gray-100 px-1 rounded">{source}</code>
        </p>
      </div>
    </div>
  );
}
