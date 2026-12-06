import { Container } from "@/components/ui/Container";

function SkeletonBar({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-line motion-reduce:animate-none ${className}`}
    />
  );
}

function SkeletonCards({ count }: { count: number }) {
  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonBar key={index} className="h-40 w-full" />
      ))}
    </div>
  );
}

/** Dimension-stable skeleton for the five-section homepage. */
export default function Loading() {
  return (
    <div aria-busy="true" className="flex-1">
      <span className="sr-only">Loading homepage content…</span>

      <div className="min-h-[70svh] bg-brand-dark lg:max-h-[860px]" />

      <Container className="py-16 sm:py-20 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-4">
            <SkeletonBar className="h-3 w-12" />
            <SkeletonBar className="h-10 w-4/5" />
            <SkeletonBar className="h-4 w-full" />
            <SkeletonBar className="h-4 w-5/6" />
            <SkeletonBar className="h-11 w-40" />
          </div>
          <SkeletonBar className="aspect-[4/3] w-full" />
        </div>
      </Container>

      <div className="border-y border-line bg-surface-raised py-16 sm:py-20 lg:py-24">
        <Container>
          <SkeletonBar className="h-9 w-56" />
          <SkeletonCards count={4} />
        </Container>
      </div>

      <Container className="py-16 sm:py-20 lg:py-24">
        <SkeletonBar className="h-9 w-64" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <SkeletonBar key={index} className="h-64 w-full" />
          ))}
        </div>
      </Container>
    </div>
  );
}
