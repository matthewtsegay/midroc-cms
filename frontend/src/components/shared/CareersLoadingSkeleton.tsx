"use client";

export function CareersLoadingSkeleton() {
  return (
    <main className="bg-[#F8F9F7] text-[#0C1511]">
      {/* Hero skeleton */}
      <section className="border-b border-neutral-200/80 bg-white pb-16 pt-32 sm:pb-24 sm:pt-40 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <div className="h-5 w-48 bg-neutral-200 rounded mx-auto" />
            <div className="mt-6 h-12 w-full bg-neutral-200 rounded mx-auto" />
            <div className="mt-5 h-6 w-3/4 bg-neutral-200 rounded mx-auto" />
          </div>
          <div className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className={`relative aspect-[4/5] overflow-hidden bg-neutral-200 rounded-[24px] ${i % 2 === 0 ? 'rounded-tl-[40px]' : 'rounded-br-[40px]'} ${i >= 2 ? 'lg:mt-8' : ''}`} />
            ))}
          </div>
        </div>
      </section>

      {/* Section A skeleton */}
      <section className="bg-[#F8F9F7] py-12 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white p-8 shadow-sm sm:p-12 lg:p-16">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <div className="h-5 w-32 bg-neutral-200 rounded" />
                <div className="mt-8 space-y-6">
                  <div className="h-10 w-3/4 bg-neutral-200 rounded" />
                  <div className="h-6 w-full bg-neutral-200 rounded" />
                  <div className="h-10 w-2/3 bg-neutral-200 rounded" />
                  <div className="h-6 w-full bg-neutral-200 rounded" />
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="relative min-h-[460px] sm:min-h-[520px]">
                  <div className="h-[280px] w-[62%] bg-neutral-200 rounded-3xl sm:w-[58%]" />
                  <div className="absolute right-0 top-[24%] h-[240px] w-[52%] bg-neutral-200 rounded-3xl sm:w-[48%]" />
                  <div className="absolute bottom-0 left-[12%] h-[200px] w-[44%] bg-neutral-200 rounded-3xl sm:w-[40%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section B skeleton */}
      <section className="bg-[#F8F9F7] py-12 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="h-5 w-48 bg-neutral-200 rounded mx-auto" />
            <div className="mt-5 h-10 w-full bg-neutral-200 rounded mx-auto" />
            <div className="mt-4 h-6 w-3/4 bg-neutral-200 rounded mx-auto" />
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-[220px] flex flex-col rounded-3xl border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-9">
                <div className="h-8 w-3/4 bg-neutral-200 rounded" />
                <div className="mt-4 h-6 w-1/2 bg-neutral-200 rounded" />
                <div className="mt-5 h-12 w-full bg-neutral-200 rounded" />
                <div className="mt-auto pt-8 h-6 w-24 bg-neutral-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section C skeleton */}
      <section className="bg-[#F8F9F7] py-12 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="h-[380px] w-full bg-neutral-200 rounded-3xl md:h-[440px]" />
        </div>
      </section>

      {/* Section D skeleton */}
      <section className="bg-[#F8F9F7] py-12 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-sm lg:grid-cols-12">
            <div className="h-[340px] bg-neutral-200 lg:col-span-4 lg:min-h-full" />
            <div className="bg-white p-8 md:p-12 lg:col-span-8 lg:p-14">
              <div className="space-y-6">
                <div className="h-6 w-1/3 bg-neutral-200 rounded" />
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-14 w-full bg-neutral-200 rounded" />
                ))}
                <div className="h-14 w-32 bg-neutral-200 rounded" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export function CareersHeaderSkeleton() {
  return (
    <main className="bg-[#F8F9F7] text-[#0C1511]">
      <section className="border-b border-neutral-200/80 bg-white pb-16 pt-32 sm:pb-24 sm:pt-40 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <div className="h-5 w-48 bg-neutral-200 rounded mx-auto" />
            <div className="mt-6 h-12 w-full bg-neutral-200 rounded mx-auto" />
            <div className="mt-5 h-6 w-3/4 bg-neutral-200 rounded mx-auto" />
          </div>
          <div className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className={`relative aspect-[4/5] overflow-hidden bg-neutral-200 rounded-[24px] ${i % 2 === 0 ? 'rounded-tl-[40px]' : 'rounded-br-[40px]'} ${i >= 2 ? 'lg:mt-8' : ''}`} />
            ))}
          </div>
        </div>
      </section>
      <section className="bg-[#F8F9F7] py-12 animate-pulse">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white p-8 shadow-sm sm:p-12 lg:p-16">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <div className="h-5 w-32 bg-neutral-200 rounded" />
                <div className="mt-8 space-y-6">
                  <div className="h-10 w-3/4 bg-neutral-200 rounded" />
                  <div className="h-6 w-full bg-neutral-200 rounded" />
                  <div className="h-10 w-2/3 bg-neutral-200 rounded" />
                  <div className="h-6 w-full bg-neutral-200 rounded" />
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="relative min-h-[460px] sm:min-h-[520px]">
                  <div className="h-[280px] w-[62%] bg-neutral-200 rounded-3xl sm:w-[58%]" />
                  <div className="absolute right-0 top-[24%] h-[240px] w-[52%] bg-neutral-200 rounded-3xl sm:w-[48%]" />
                  <div className="absolute bottom-0 left-[12%] h-[200px] w-[44%] bg-neutral-200 rounded-3xl sm:w-[40%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}