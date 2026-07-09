export default function GlobalLoading() {
  return (
    <main className="kj-section min-h-[70vh]">
      <div className="kj-container">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="kj-loading-card">
            <div className="h-6 w-32 rounded-full bg-orange-100" />
            <div className="mt-6 space-y-4">
              <div className="kj-skeleton-line h-10 w-3/4" />
              <div className="kj-skeleton-line h-4 w-full" />
              <div className="kj-skeleton-line h-4 w-5/6" />
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="kj-skeleton-line h-12" />
              <div className="kj-skeleton-line h-12" />
              <div className="kj-skeleton-line h-12" />
            </div>
          </section>

          <aside className="kj-loading-card hidden lg:block">
            <div className="kj-skeleton-line h-44" />
            <div className="mt-5 space-y-3">
              <div className="kj-skeleton-line h-4 w-2/3" />
              <div className="kj-skeleton-line h-4 w-full" />
              <div className="kj-skeleton-line h-4 w-4/5" />
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
