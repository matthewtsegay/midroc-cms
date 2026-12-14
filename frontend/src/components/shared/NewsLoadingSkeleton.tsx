"use client";

export function NewsLoadingSkeleton() {
  return (
    <div className="bg-[#F8F9F7] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header skeleton */}
        <p className="mb-8 text-sm text-ink-muted animate-pulse">
          <span className="h-5 w-32 bg-neutral-200 rounded inline-block" />
        </p>

        {/* Filters skeleton */}
        <div className="space-y-6 animate-pulse">
          <div>
            <h2 className="text-sm font-semibold text-brand-dark h-5 w-24 bg-neutral-200 rounded mb-3" />
            <div className="flex flex-wrap gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-brand-dark h-5 w-24 bg-neutral-200 rounded mb-3" />
            <div className="flex flex-wrap gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
              ))}
            </div>
          </div>
          <form className="grid gap-4 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:grid-cols-2 sm:p-10 lg:grid-cols-[1fr_1fr_0.7fr_auto] lg:items-end animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 w-full bg-neutral-200 rounded" />
            ))}
            <div className="h-14 w-32 bg-neutral-200 rounded" />
          </form>
        </div>

        {/* News cards skeleton */}
        <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <li key={i} className="h-full">
              <div className="group relative flex h-[420px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgba(16,42,67,0.12)] ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-[0_20px_45px_rgba(16,42,67,0.2)]">
                <div className="absolute inset-0 h-[220px] w-full bg-neutral-200" />
                <div className="absolute inset-0 h-[220px] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="relative flex flex-1 flex-col justify-end p-6 md:p-8">
                  <div className="h-5 w-24 bg-white/30 rounded" />
                  <div className="mt-3 h-8 w-48 bg-white/30" />
                  <div className="mt-3 h-4 w-64 bg-white/30" />
                  <div className="mt-5 h-4 w-32 bg-white/30 self-start" />
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Pagination skeleton */}
        <nav className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 animate-pulse">
          <span className="text-sm text-ink-muted h-5 w-32 bg-neutral-200 rounded inline-block" />
          <div className="flex gap-3">
            <div className="h-11 w-24 bg-neutral-200 rounded-xl" />
            <div className="h-11 w-24 bg-neutral-200 rounded-xl" />
          </div>
        </nav>
      </div>
    </div>
  );
}

export function NewsHeaderSkeleton() {
  return (
    <div className="animate-pulse">
      <p className="mb-8 text-sm text-ink-muted">
        <span className="h-5 w-32 bg-neutral-200 rounded inline-block" />
      </p>
      <div className="space-y-6">
        <div>
          <h2 className="text-sm font-semibold text-brand-dark h-5 w-24 bg-neutral-200 rounded mb-3" />
          <div className="flex flex-wrap gap-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-brand-dark h-5 w-24 bg-neutral-200 rounded mb-3" />
          <div className="flex flex-wrap gap-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
            ))}
          </div>
        </div>
        <form className="grid gap-4 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:grid-cols-2 sm:p-10 lg:grid-cols-[1fr_1fr_0.7fr_auto] lg:items-end">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 w-full bg-neutral-200 rounded" />
          ))}
          <div className="h-14 w-32 bg-neutral-200 rounded" />
        </form>
      </div>
    </div>
  );
}