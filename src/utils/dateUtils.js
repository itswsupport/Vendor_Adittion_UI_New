// Date/time helpers. The JSP used moment():
//   regDate = moment().format("YYYY-MM-DD")
//   regTime = moment().format("hh:mm A")
// These produce the exact same strings without pulling in moment.

const pad = (n) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" — e.g. 2026-11-18 */
export function todayDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "hh:mm A" — e.g. 03:07 PM */
export function nowTime(d = new Date()) {
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${pad(h12)}:${pad(d.getMinutes())} ${h >= 12 ? "PM" : "AM"}`;
}

/** { regDate, regTime } — the pair every save call sends. */
export function regStamp() {
  const d = new Date();
  return { regDate: todayDate(d), regTime: nowTime(d) };
}

/** "YYYY-MM-DD" -> "DD-MM-YYYY" for display. Leaves anything else unchanged. */
export function formatDisplayDate(value) {
  if (!value) return "";
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : String(value);
}
