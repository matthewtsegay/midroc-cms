import Link from "next/link";

import type { EmploymentType, JobOpeningList } from "@/lib/api/types";
import { Card } from "@/components/ui/Card";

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
  const employmentType = EMPLOYMENT_TYPE_LABELS[job.employment_type];
  const closingDate = formatCareerDate(job.closing_date);

  const card = (
    <Card className="flex h-full flex-col p-6 transition-shadow hover:shadow-md">
      <div className="flex flex-wrap gap-2">
        {department ? (
          <span className="rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-semibold text-brand-primary">
            {department}
          </span>
        ) : null}
        {employmentType ? (
          <span className="rounded-full bg-brand-gold-soft px-3 py-1 text-xs font-semibold text-brand-dark">
            {employmentType}
          </span>
        ) : null}
      </div>

      <h2 className="mt-4 text-xl font-semibold leading-snug tracking-tight text-brand-dark">
        {job.title}
      </h2>
      {location ? (
        <p className="mt-2 text-sm text-ink-muted">{job.location}</p>
      ) : null}
      {closingDate ? (
        <p className="mt-auto pt-6 text-sm text-ink-muted">
          Closing{" "}
          <time dateTime={job.closing_date ?? undefined}>{closingDate}</time>
        </p>
      ) : null}
    </Card>
  );

  return job.slug.trim() ? (
    <Link
      href={`/careers/${encodeURIComponent(job.slug)}`}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {card}
    </Link>
  ) : (
    card
  );
}
