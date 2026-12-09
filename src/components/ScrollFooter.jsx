// Footer — exactly the TMS footer (uitms/src/components/Footer.jsx): left-aligned, uppercase,
// muted 11px text on a light bar with a top border, sitting UNDER the page (normal flow), not
// floating over it. VAS keeps its version number on the right, in the same style.
export default function ScrollFooter() {
  return (
    <footer className="flex items-center justify-between gap-4 border-t border-gray-200 bg-[#f4f6f9] px-4 py-2 text-left text-[11px] uppercase tracking-wide text-gray-500">
      <span>Copyright &copy; 2021-2026 Rucha Engineers Pvt. Ltd. All rights reserved.</span>
      <span className="whitespace-nowrap">Version 2.0.0</span>
    </footer>
  );
}
