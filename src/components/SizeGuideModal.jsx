import { useEffect } from "react";
import { Ruler, X } from "lucide-react";

const GENERAL_SIZE_ROWS = [
  { size: "S", chest: "36 – 38 in", waist: "28 – 30 in", length: "27 in" },
  { size: "M", chest: "38 – 40 in", waist: "30 – 32 in", length: "28 in" },
  { size: "L", chest: "40 – 42 in", waist: "32 – 34 in", length: "29 in" },
  { size: "XL", chest: "42 – 44 in", waist: "34 – 36 in", length: "30 in" },
  { size: "XXL", chest: "44 – 46 in", waist: "36 – 38 in", length: "31 in" },
];

export default function SizeGuideModal({ open, onClose, productName }) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-hover)] text-[var(--text-primary)] space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-primary)] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[var(--text-muted)]">
              <Ruler className="h-3.5 w-3.5" />
              <span>Size Guide</span>
            </div>
            <h2 id="size-guide-title" className="text-2xl font-serif font-light text-[var(--text-primary)]">
              {productName ? `${productName} — Sizing` : "General Size Guide"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--btn-secondary-hover)] transition shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-section)] p-4 text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-medium">General Guidance:</strong>{" "}
          Product-specific measurements are not currently stored in our catalog. Use the standard apparel guide below as a general reference.
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-primary)]">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-[var(--surface-input)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Chest</th>
                <th className="px-4 py-3 font-medium">Waist</th>
                <th className="px-4 py-3 font-medium">Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-primary)]">
              {GENERAL_SIZE_ROWS.map((row) => (
                <tr key={row.size} className="hover:bg-[var(--bg-primary)] transition-colors">
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{row.size}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{row.chest}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{row.waist}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="luxury-button-primary py-2.5 px-6 text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
