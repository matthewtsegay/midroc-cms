"use client";

import { useEffect, useMemo, useState } from "react";
import { CareerApplicationForm } from "@/components/careers/CareerApplicationForm";
import type { JobOpeningList } from "@/lib/api/types";

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
};

// Verified local project/construction images (served from /public/images/*).
// Rendered with standard <img> to avoid next/image host-config/runtime issues.
const P = {
  hero1: "/images/careers/hero-1.jpg", // Amudi Plaza / landmark construction
  hero2: "/images/careers/hero-2.jpg", // Sheraton / landmark architecture
  hero3: "/images/careers/hero-3.jpg", // G2 / major building project
  hero4: "/images/careers/hero-4.jpg", // Civil engineering / infrastructure
  banner:
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=85",
  cultureTopLeft:
    "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
  cultureRight:
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80",
  cultureBottom:
    "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=80",
  roster: "/images/careers/roster.jpg", // Construction/corporate project backdrop
} as const;

function labelEmployment(value: string) {
  return EMPLOYMENT_TYPE_LABELS[value] || value.replaceAll("_", " ").toLowerCase();
}

function metaLine(job: JobOpeningList) {
  const location = (job.location || "").trim();
  const left = location || "Location to be confirmed";
  const right = labelEmployment(job.employment_type) || "Role";
  return { left, right };
}

function summaryFor(job: JobOpeningList) {
  const s = job.summary?.trim();
  if (s) return s;
  const dept = job.department?.trim();
  const loc = job.location?.trim();
  return `Join Midroc${dept ? ` in ${dept}` : ""}${loc ? ` based in ${loc}` : ""} and contribute to meaningful work that supports growth, quality delivery, and lasting impact across our projects.`;
}

function ApplyModal({
  job,
  onClose,
}: {
  job: JobOpeningList;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0C1511]/45 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Apply for ${job.title}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:max-w-3xl sm:rounded-[28px]">
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200/80 px-6 py-5 sm:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D9A826]">
              Role application
            </p>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#0C1511]">
              {job.title}
            </h3>
            <p className="mt-1 text-sm text-[#4B5550]">
              {[job.department, job.location].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-[#4B5550] transition hover:border-[#143D29]/30 hover:text-[#143D29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826]"
            aria-label="Close application form"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-6 sm:px-8 sm:py-8">
          <CareerApplicationForm
            jobOpeningSlug={job.slug}
            variant="underline"
            title="Apply for this role"
            description="Share your details and CV. Our recruitment team reviews every application carefully and contacts shortlisted candidates."
            submitLabel="Submit application"
          />
        </div>
      </div>
    </div>
  );
}

export function CareersPageClient({ jobs }: { jobs: JobOpeningList[] }) {
  const [selected, setSelected] = useState<JobOpeningList | null>(null);

  const openings = useMemo(() => jobs.filter((j) => j.title?.trim()), [jobs]);

  return (
    <main className="bg-[#F8F9F7] text-[#0C1511]">
      {/* Hero */}
      <section className="border-b border-neutral-200/80 bg-white pb-16 pt-32 sm:pb-24 sm:pt-40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
              Careers at Midroc
            </p>
            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.12] tracking-[-0.025em] text-[#0C1511] sm:text-5xl lg:text-[56px]">
              What It Means to{" "}
              <span className="inline-block rounded-l-2xl border-2 border-r-0 border-[#D9A826] px-3.5 py-0.5 text-[#0C1511]">
                Work
              </span>{" "}
              at Midroc
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4B5550] sm:text-lg">
              Build meaningful work with people who value integrity, craft, and
              long-term impact across Ethiopia&apos;s most important industries.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { src: P.hero1, alt: "Midroc team members collaborating around a table", r: "rounded-[24px] rounded-tl-[40px]" },
              { src: P.hero2, alt: "Professionals planning work together in a bright office", r: "rounded-[24px] rounded-br-[40px] lg:mt-8" },
              { src: P.hero3, alt: "A modern workplace environment at Midroc", r: "rounded-[24px] rounded-tl-[40px] lg:-mt-2" },
              { src: P.hero4, alt: "A team workshop focused on solving problems together", r: "rounded-[24px] rounded-br-[40px] lg:mt-10" },
            ].map((img) => (
              <div key={img.src} className={`relative aspect-[4/5] overflow-hidden bg-neutral-100 ${img.r}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section A */}
      <section className="bg-[#F8F9F7] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white p-8 shadow-sm sm:p-12 lg:p-16">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
                  Our culture
                </p>
                <div className="mt-8">
                  <div>
                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-4xl">
                      Nurturing talent, growing together
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-neutral-600">
                      We create room for people to learn, lead, and do work they
                      are proud of. Growth at Midroc is built through trust,
                      responsibility, and real opportunities to make an impact.
                    </p>
                  </div>
                  <div className="mt-10">
                    <h3 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
                      Culture that connects
                    </h3>
                    <p className="mt-4 text-base leading-relaxed text-neutral-600">
                      Our teams bring different skills together with respect and
                      shared purpose. We collaborate openly, solve practical
                      problems, and support one another from site to office.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="relative min-h-[460px] sm:min-h-[520px]">
                  <div className="relative z-10 aspect-[4/3] w-[62%] overflow-hidden rounded-3xl bg-neutral-100 shadow-sm sm:w-[58%]">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-3 -left-3 -top-3 z-20 w-16 rounded-l-[28px] border-b-2 border-l-2 border-t-2 border-[#C9A227]"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={P.cultureTopLeft}
                      alt="Team workshop and collaboration in a modern office"
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>

                  <div className="absolute right-0 top-[24%] z-20 aspect-[4/5] w-[52%] overflow-hidden rounded-3xl border-[6px] border-white bg-neutral-100 shadow-md sm:w-[48%]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={P.cultureRight}
                      alt="Colleagues collaborating together in a bright office lounge"
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>

                  <div className="absolute bottom-0 left-[12%] z-10 aspect-[4/5] w-[44%] overflow-hidden rounded-3xl bg-neutral-100 shadow-sm sm:w-[40%]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={P.cultureBottom}
                      alt="Team community and sustainability initiative outdoors"
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section B */}
      <section className="bg-[#F8F9F7] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
              Join our team
            </p>
            <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.02em] text-[#0C1511] sm:text-4xl">
              Let&apos;s work together.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4B5550]">
              Explore open roles and find where your skills can make a real
              difference.
            </p>
          </div>

          {openings.length > 0 ? (
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
              {openings.map((job) => {
                const meta = metaLine(job);
                return (
                  <article
                    key={job.slug || job.title}
                    className="flex min-h-[220px] flex-col rounded-3xl border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-9"
                  >
                    <h3 className="text-xl font-bold tracking-tight text-[#0C1511] sm:text-[22px]">
                      {job.title}
                    </h3>
                    <p className="mt-4 text-sm font-semibold text-[#143D29]">
                      <span>{meta.left}</span>
                      <span className="mx-3 text-neutral-300">|</span>
                      <span>{meta.right}</span>
                    </p>
                    <p className="mt-5 line-clamp-3 text-[15px] leading-relaxed text-[#4B5550]">
                      {summaryFor(job)}
                    </p>
                    <div className="mt-auto pt-8">
                      <button
                        type="button"
                        onClick={() => setSelected(job)}
                        className="inline-flex items-center border-b-2 border-[#143D29] pb-1 text-sm font-bold text-[#143D29] transition-colors hover:border-[#D9A826] hover:text-[#D9A826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-4"
                      >
                        Apply
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mx-auto mt-12 max-w-3xl rounded-3xl border border-neutral-200/70 bg-white p-8 text-center shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
              <h3 className="text-xl font-bold tracking-tight text-[#0C1511]">
                No open positions right now
              </h3>
              <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-[#4B5550]">
                We don&apos;t have published vacancies at the moment. You can still
                share your profile below and we&apos;ll reach out when a suitable role
                opens.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Section C */}
      <section className="bg-[#F8F9F7] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={P.banner}
            alt="Team collaborating together in a bright modern workspace"
            loading="lazy"
            decoding="async"
            className="h-[380px] w-full rounded-3xl object-cover md:h-[440px]"
          />
        </div>
      </section>

      {/* Section D */}
      <section className="bg-[#F8F9F7] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-sm lg:grid-cols-12">
            <div className="relative flex min-h-[340px] flex-col justify-end overflow-hidden p-8 text-white md:p-10 lg:col-span-4 lg:min-h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={P.roster}
                alt="Corporate workshop and conference room session"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[#143D29]/85 mix-blend-multiply" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C1511]/70 via-[#0C1511]/15 to-transparent" />
              <div className="relative flex flex-col justify-end">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Talent roster
                </h2>
                <p className="mt-4 max-w-sm text-sm leading-7 text-white/85">
                  No open role that fits? Join the roster and we will come back to
                  you when the right role opens.
                </p>
              </div>
            </div>

            <div className="bg-white p-8 md:p-12 lg:col-span-8 lg:p-14">
              <CareerApplicationForm variant="underline" submitLabel="Join the roster" />
            </div>
          </div>
        </div>
      </section>

      {selected ? <ApplyModal job={selected} onClose={() => setSelected(null)} /> : null}
    </main>
  );
}
