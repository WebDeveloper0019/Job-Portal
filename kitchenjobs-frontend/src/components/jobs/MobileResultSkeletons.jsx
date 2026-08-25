export default function MobileResultSkeletons({ count = 3 }) {
  return (
    <div className="space-y-3 lg:hidden" aria-label="Loading results" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="flex gap-3">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-100" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </div>
            <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-100" />
          </div>
          <div className="mt-4 flex gap-2">
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="h-3 w-20 rounded bg-slate-100" />
          </div>
          <div className="mt-3 h-4 w-32 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
