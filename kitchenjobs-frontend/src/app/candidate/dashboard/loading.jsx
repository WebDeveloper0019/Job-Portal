export default function CandidateDashboardLoading() {
  return (
    <div className="mt-2 space-y-8">
      <section className="relative min-h-[520px] overflow-hidden rounded-[32px] border border-orange-100 bg-white px-8 py-10 shadow-sm lg:px-12">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/50 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-orange-50 blur-3xl" />

        <div className="relative z-10 grid items-center gap-12 lg:grid-cols-2">
          <div className="max-w-xl">
            <div className="h-8 w-36 animate-pulse rounded-full bg-orange-50" />
            <div className="mt-6 space-y-3">
              <div className="h-12 w-full max-w-md animate-pulse rounded-2xl bg-gray-100" />
              <div className="h-12 w-64 animate-pulse rounded-2xl bg-orange-100" />
            </div>
            <div className="mt-5 space-y-2">
              <div className="h-4 w-full max-w-lg animate-pulse rounded-full bg-gray-100" />
              <div className="h-4 w-4/5 animate-pulse rounded-full bg-gray-100" />
            </div>
            <div className="mt-7 h-16 w-full animate-pulse rounded-2xl border border-orange-100 bg-gray-50" />
            <div className="mt-6 flex gap-3">
              <div className="h-12 w-36 animate-pulse rounded-xl bg-orange-100" />
              <div className="h-12 w-32 animate-pulse rounded-xl bg-gray-100" />
            </div>
          </div>

          <div className="hidden justify-center lg:flex">
            <div className="h-[360px] w-full max-w-[420px] animate-pulse rounded-[32px] bg-orange-50" />
          </div>
        </div>
      </section>

      <DashboardSectionSkeleton />
      <DashboardSectionSkeleton />

      <section className="rounded-[30px] bg-white p-6 shadow-sm">
        <div className="mb-6 space-y-2">
          <div className="h-6 w-40 animate-pulse rounded-full bg-gray-100" />
          <div className="h-4 w-72 animate-pulse rounded-full bg-gray-100" />
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-[24px] border border-orange-100 p-5"
            >
              <div className="mb-4 h-12 w-12 animate-pulse rounded-2xl bg-orange-50" />
              <div className="h-5 w-44 animate-pulse rounded-full bg-gray-100" />
              <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-gray-100" />
              <div className="mt-2 h-4 w-4/5 animate-pulse rounded-full bg-gray-100" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function DashboardSectionSkeleton() {
  return (
    <section className="rounded-[30px] bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-56 animate-pulse rounded-full bg-gray-100" />
          <div className="h-4 w-72 animate-pulse rounded-full bg-gray-100" />
        </div>
        <div className="hidden gap-2 sm:flex">
          <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-10 w-10 animate-pulse rounded-xl bg-orange-100" />
        </div>
      </div>

      <div className="flex gap-4 overflow-hidden">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="min-w-[285px] rounded-[24px] border border-orange-100 bg-[#FFFCFA] p-5"
          >
            <div className="flex items-start justify-between">
              <div className="h-12 w-12 animate-pulse rounded-2xl bg-orange-50" />
              <div className="h-7 w-20 animate-pulse rounded-full bg-orange-50" />
            </div>
            <div className="mt-5 h-5 w-40 animate-pulse rounded-full bg-gray-100" />
            <div className="mt-3 h-4 w-32 animate-pulse rounded-full bg-gray-100" />
            <div className="mt-5 space-y-2">
              <div className="h-4 w-44 animate-pulse rounded-full bg-gray-100" />
              <div className="h-4 w-52 animate-pulse rounded-full bg-gray-100" />
              <div className="h-4 w-36 animate-pulse rounded-full bg-gray-100" />
            </div>
            <div className="mt-5 h-px bg-orange-100" />
            <div className="mt-4 h-4 w-24 animate-pulse rounded-full bg-gray-100" />
          </div>
        ))}
      </div>
    </section>
  );
}
