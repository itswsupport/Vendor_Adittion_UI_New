// SweetAlert helpers shared by the Admin Setting masters (same behaviour as the AMS masters).
import Swal from "sweetalert2";

const BLUE = "#3482AE";

/**
 * Success message: a box in the centre of the page with the green tick centred above the
 * message. No button — it closes by itself after 2.5 s (or on a click outside it).
 */
export const savedToast = (title) =>
  Swal.fire({
    position: "center",
    icon: "success",
    title,
    width: 420,
    padding: "1.5rem",
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });

/** Blocking warning with one OK button. */
export const warnAlert = (title, text) =>
  Swal.fire({ icon: "warning", title, text, confirmButtonColor: BLUE });

/**
 * UPDATE confirmation listing each changed field FROM → TO.
 * Resolves true when confirmed. If nothing changed it says so and resolves false.
 *
 * @param before  the row as loaded
 * @param after   the values about to be sent
 * @param labels  { field: "Label" } — only these fields are compared
 * @param show    optional { field: (value) => displayText }
 * @param what    e.g. `category "BOP"`
 */
export async function confirmMasterUpdate(before, after, { labels, show = {}, what }) {
  const fmt = (k, v) => {
    const out = show[k] ? show[k](v) : v;
    return out === null || out === undefined || String(out).trim() === "" ? "-" : String(out);
  };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const changes = Object.keys(labels).filter((k) => fmt(k, before?.[k]) !== fmt(k, after?.[k]));
  if (changes.length === 0) {
    await Swal.fire({ icon: "info", title: "Nothing changed", text: "Change a value before updating.", confirmButtonColor: BLUE });
    return false;
  }

  const rows = changes
    .map(
      (k) =>
        `<tr><td style="padding:4px 8px;font-weight:600;text-align:left">${esc(labels[k])}</td>` +
        `<td style="padding:4px 8px;text-align:left">${esc(fmt(k, before?.[k]))}</td>` +
        `<td style="padding:4px 8px">→</td>` +
        `<td style="padding:4px 8px;text-align:left;color:${BLUE};font-weight:600">${esc(fmt(k, after?.[k]))}</td></tr>`
    )
    .join("");

  const res = await Swal.fire({
    icon: "question",
    title: `Update ${what}?`,
    html: `<table style="margin:0 auto;font-size:14px">${rows}</table>`,
    showCancelButton: true,
    confirmButtonText: "UPDATE",
    cancelButtonText: "CANCEL",
    confirmButtonColor: BLUE,
  });
  return res.isConfirmed;
}
