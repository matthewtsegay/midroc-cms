import type { CoreValue } from "@/lib/api/types";

import { Card } from "@/components/ui/Card";

/**
 * Core Value card with lift, gold shadow, and animated gold border on hover/focus.
 * Border draws clockwise around all four sides.
 * Combines three effects: upward movement + animated gold outline + gold shadow.
 */
export function ValueCard({ value }: { value: CoreValue }) {
  return (
    <div className="relative group">
      {/* Animated gold border - four elements for each side, drawn clockwise */}
      <div
        className="absolute inset-0 rounded-[inherit] pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 motion-reduce:transition-none"
        aria-hidden="true"
      >
        {/* Top border - draws left to right (1st) */}
        <span
          className="absolute top-0 left-0 h-[2px] w-0 bg-brand-gold origin-left group-hover:w-full transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transformOrigin: "left" }}
        />
        {/* Right border - draws top to bottom (2nd, delayed) */}
        <span
          className="absolute top-0 right-0 w-[2px] h-0 bg-brand-gold origin-top group-hover:h-full transition-transform duration-500 ease-out delay-125 motion-reduce:transition-none"
          style={{ transformOrigin: "top" }}
        />
        {/* Bottom border - draws right to left (3rd, delayed) */}
        <span
          className="absolute bottom-0 right-0 h-[2px] w-0 bg-brand-gold origin-right group-hover:w-full transition-transform duration-500 ease-out delay-250 motion-reduce:transition-none"
          style={{ transformOrigin: "right" }}
        />
        {/* Left border - draws bottom to top (4th, delayed) */}
        <span
          className="absolute bottom-0 left-0 w-[2px] h-0 bg-brand-gold origin-bottom group-hover:h-full transition-transform duration-500 ease-out delay-375 motion-reduce:transition-none"
          style={{ transformOrigin: "bottom" }}
        />
      </div>

      <Card
        className="relative z-10 flex h-full flex-col border-transparent bg-brand-primary-soft/60 p-6 shadow-none transition-all duration-500 hover:-translate-y-8 hover:shadow-[0_24px_48px_rgba(201,162,39,0.25)] group-hover:border-brand-gold motion-reduce:transition-none group"
      >
        <span
          aria-hidden="true"
          className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-brand-gold/45 bg-white transition-all duration-300 group-hover:border-brand-gold group-hover:bg-brand-gold/10 group-hover:scale-110 group-hover:rotate-45 motion-reduce:transition-none"
        >
          <span className="h-2.5 w-2.5 rotate-45 bg-brand-gold transition-transform duration-300 group-hover:scale-110 group-hover:rotate-225 motion-reduce:transition-none" />
        </span>

        <h3 className="text-lg font-semibold leading-snug tracking-tight text-brand-dark">
          {value.title}
        </h3>

        {value.description.trim() ? (
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            {value.description}
          </p>
        ) : null}
      </Card>
    </div>
  );
}