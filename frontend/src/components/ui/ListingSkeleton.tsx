import { Container } from "@/components/ui/Container";

/** Dimension-stable loading skeleton for CMS-backed listing routes. */
export function ListingSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex-1">
      <span className="sr-only">Loading {label}…</span>

      <header className="border-b border-line bg-white">
        <Container className="py-12 sm:py-16">
          <div className="h-11 w-64 animate-pulse rounded bg-line motion-reduce:animate-none" />
          <div className="mt-4 h-4 w-40 animate-pulse rounded bg-line motion-reduce:animate-none" />
        </Container>
      </header>

      <Container className="py-10 sm:py-14 lg:py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl bg-line motion-reduce:animate-none"
            />
          ))}
        </div>
      </Container>
    </div>
  );
}
