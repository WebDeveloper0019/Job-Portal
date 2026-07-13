import { Loader2 } from "lucide-react";

export default function SimpleLoader({
  label = "Loading...",
  fullHeight = false,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-center ${
        fullHeight ? "min-h-[55vh]" : "py-8"
      } ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-orange-100 bg-white text-[#F97316] shadow-sm">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold text-slate-500">{label}</span>
    </div>
  );
}
