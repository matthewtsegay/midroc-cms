import Link from "next/link";

import type { EmploymentType, JobOpeningList } from "@/lib/api/types";

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
  "": "",
};

const CAREER_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatCareerDate(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : CAREER_DATE_FORMATTER.format(date);
}

export function JobOpeningCard({ job }: { job: JobOpeningList }) {
  const department = job.department.trim();
  const location = job.location.trim();
  const summary = job.summary.trim();
  const employmentType = EMPLOYMENT_TYPE_LABELS[job.employment_type];
  const closingDate = formatCareerDate(job.closing_date);
  const slug = job.slug.trim();
  const detailHref = slug ? `/careers/${encodeURIComponent(slug)}` : null;

  return (
    <article className="group flex h-full flex-col rounded-[20px] border border-line/60 bg-white p-6 shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7">
      <div className="flex flex-wrap gap-2">
        {employmentType ? (
          <span className="inline-flex items-center rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-semibold text-brand-primary ring-1 ring-brand-primary/10">
            {employmentType}
          </span>
        ) : null}
        {department ? (
          <span className="inline-flex items-center rounded-full bg-brand-gold-soft px-3 py-1 text-xs font-semibold text-[#8a6a12] ring-1 ring-brand-gold/20">
            {department}
          </span>
        ) : null}
        {location ? (
          <span className="inline-flex items-center rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-muted ring-1 ring-black/5">
            {location}
          </span>
        ) : null}
      </div>

      <h2 className="mt-5 text-xl font-semibold leading-snug tracking-tight text-brand-dark sm:text-[1.35rem]">
        {detailHref ? (
          <Link
            href={detailHref}
            className="rounded-sm transition-colors hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            {job.title}
          </Link>
        ) : (
          job.title
        )}
      </h2>

      {summary ? (
        <p className="mt-3 line-clamp-3 text-sm leading-7 text-ink-muted sm:text-[15px]">
          {summary}
        </p>
      ) : (
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          View the full role details and application information.
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line/70 pt-5">
        <div className="min-w-0">
          {closingDate ? (
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              Deadline
            </p>
          ) : null}
          {closingDate ? (
            <p className="mt-1 text-sm font-medium text-ink">
              <time dateTime={job.closing_date ?? undefined}>{closingDate}</time>
            </p>
          ) : (
            <p className="text-sm text-ink-muted">Open opportunity</p>
          )}
        </div>

        {detailHref ? (
          <Link
            href={detailHref}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-forest-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Apply Now
          </Link>
        ) : null}
      </div>
    </article>
  );
}
