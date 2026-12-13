import { Container } from "@/components/ui/Container";

/**
 * Fixed skeleton shown while the header data streams in.
 * The real header (rendered inside the layout Suspense boundary) reserves the
 * inner-page offset via `--header-height` once it mounts.
 */
export function SiteHeaderFallback() {
  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-0 z-40 w-full">
      <div className="h-[28px] bg-[#F8F9F7]" />
      <div className="border-b border-neutral-200/70 bg-white/95 shadow-sm backdrop-blur-md">
        <Container className="flex min-h-[4.5rem] items-center justify-between gap-4 py-3.5 sm:min-h-[5rem] sm:gap-6">
          <div className="h-12 w-40 rounded-md bg-line sm:h-16 sm:w-56" />
          <div className="hidden items-center gap-6 xl:flex">
            <div className="h-4 w-14 rounded bg-line" />
            <div className="h-4 w-20 rounded bg-line" />
            <div className="h-4 w-24 rounded bg-line" />
            <div className="h-4 w-28 rounded bg-line" />
            <div className="h-4 w-24 rounded bg-line" />
            <div className="h-4 w-20 rounded bg-line" />
          </div>
          <div className="h-11 w-11 rounded-md bg-line xl:hidden" />
        </Container>
      </div>
    </div>
  );
}
