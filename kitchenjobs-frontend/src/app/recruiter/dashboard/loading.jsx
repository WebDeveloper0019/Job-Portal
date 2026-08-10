export default function RecruiterDashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
      <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
