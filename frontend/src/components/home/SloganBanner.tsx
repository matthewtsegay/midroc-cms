"use client";

import Link from "next/link";

import { Container } from "@/components/ui/Container";

/**
 * Slogan banner with dark forest green surface, dual-tone white & gold text,
 * quotation marks, eyebrow label, and a Careers link.
 */
export function SloganBanner() {
  return (
    <section
      aria-label="Company slogan"
      className="my-8 sm:my-10 px-4 sm:px-6"
    >
      <Container>
        <div className="mx-auto max-w-5xl rounded-2xl sm:rounded-3xl border border-white/10 bg-[#143D29] px-7 py-8 sm:px-12 sm:py-10 border-white/10 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F2C94C] mb-2.5">
              MIDROC INVESTMENT GROUP — CAREERS
            </p>
            <h2 className="text-xl sm:text-2xl lg:text-[28px] font-bold leading-snug tracking-[-0.015em] text-white max-w-xl">
              <span className="text-[#F2C94C]">“</span>
              Building the Future Through{" "}
              <span className="text-[#F2C94C]">Excellence &amp; Innovation</span>
              <span className="text-[#F2C94C]">”</span>
            </h2>
          </div>

          {/* Careers Link */}
          <Link
            href="/careers"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#D9A826] hover:bg-[#e4b535] text-[#112A1E] font-semibold text-sm px-6 py-3 transition-colors duration-200 whitespace-nowrap"
          >
            Join Our Team
            <svg
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-200 hover:translate-x-1 motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                d="M5 12h14M12 5l7 7-7 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </Container>
    </section>
  );
}