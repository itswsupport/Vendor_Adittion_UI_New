"use client";

/**
 * The ONE content card every VAS screen uses (User, Admin Setting, Approver-1/2/3, Reports):
 * a white card with the blue title bar on top and padded content below.
 *
 *   <SectionCard title="Pending List" actions={<button…/>}>{table}</SectionCard>
 *
 * Standard (keep every screen to it):
 *   card       white, 3px corners, light border + shadow, 16px below it (mb-4)
 *   title bar  #3482AE, 38px high, 12px semibold uppercase white text, 10px from the sides
 *   content    12px padding on all four sides
 *
 * color   optional title-bar colour (e.g. matches the dashboard card that was clicked)
 * flush   true = no content padding (the content brings its own)
 */
export const CARD_CLASS = "mb-4 overflow-hidden rounded-[3px] border border-gray-200 bg-white shadow-sm";
export const BAR_CLASS =
  "flex min-h-[38px] flex-wrap items-center justify-between gap-2 px-[10px] py-1.5 text-[12px] font-semibold uppercase text-white";
export const BAR_COLOR = "#3482AE";

export default function SectionCard({ title, actions, color = BAR_COLOR, flush = false, className = "", children }) {
  return (
    <section className={`${CARD_CLASS} ${className}`}>
      {title != null && (
        <div className={BAR_CLASS} style={{ backgroundColor: color }}>
          <h3 className="text-[12px] font-semibold uppercase">{title}</h3>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {/* The first child's own top margin is dropped so the 12px padding is the gap. */}
      <div className={flush ? "" : "p-3 [&>*:first-child]:mt-0"}>{children}</div>
    </section>
  );
}
