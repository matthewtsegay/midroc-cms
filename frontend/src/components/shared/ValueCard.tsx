import type { CoreValue } from "@/lib/api/types";

/**
 * Core Value card with a crisp white surface, subtle border, soft shadow,
 * and Midroc-gold border highlight on hover/focus.
 */
export function ValueCard({ value }: { value: CoreValue }) {
  return (
    <div
      role="group"
      aria-label={value.title}
      tabIndex={0}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-sm transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-brand-gold/60 hover:shadow-md focus-visible:border-brand-gold focus-visible:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span
        aria-hidden="true"
        className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-brand-gold/45 bg-white transition-all duration-300 ease-out group-hover:border-brand-gold group-hover:bg-brand-gold/10 group-focus-visible:border-brand-gold group-focus-visible:bg-brand-gold/10 motion-safe:group-hover:scale-110 motion-safe:group-hover:rotate-45 motion-safe:group-focus-visible:scale-110 motion-safe:group-focus-visible:rotate-45 motion-reduce:transition-none"
      >
        <span className="h-2.5 w-2.5 rotate-45 bg-brand-gold transition-transform duration-300 ease-out motion-safe:group-hover:scale-110 motion-safe:group-hover:rotate-225 motion-safe:group-focus-visible:scale-110 motion-safe:group-focus-visible:rotate-225 motion-reduce:transition-none" />
      </span>

      <h3 className="text-lg font-semibold leading-snug tracking-tight text-[#0C1511]">
        {value.title}
      </h3>

      {value.description.trim() ? (
        <p className="mt-3 text-sm leading-6 text-[#3F4743]">
          {value.description}
        </p>
      ) : null}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-brand-gold/80 transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
      />
    </div>
  );
}