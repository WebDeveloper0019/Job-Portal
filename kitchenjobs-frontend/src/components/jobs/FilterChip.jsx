import { X } from "lucide-react";

export default function FilterChip({ label, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#F97316] transition hover:border-orange-200 hover:bg-orange-100"
      aria-label={`Remove ${label}`}
    >
      <span className="truncate">{label}</span>
      <X size={13} className="shrink-0" />
    </button>
  );
}
