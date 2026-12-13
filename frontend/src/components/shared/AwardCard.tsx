import Image from "next/image";

import type { Award } from "@/lib/api/types";

const AWARD_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatAwardDate(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return AWARD_DATE_FORMATTER.format(date);
}

/** Award card backed entirely by published Award fields. */
export function AwardCard({ award }: { award: Award }) {
  const awardDate = formatAwardDate(award.award_date);
  const organization = award.issuing_organization.trim();
  const description = award.description.trim();

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line/60 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
      <div className="relative aspect-[16/10] bg-brand-primary-soft">
        {award.image ? (
          <Image
            src={award.image}
            alt={award.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-end bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.28),transparent_45%),linear-gradient(145deg,#1b4d3e_0%,#15392f_100%)] p-6"
          >
            <span className="h-1 w-16 rounded-full bg-brand-gold" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        {awardDate ? (
          <time
            dateTime={award.award_date ?? undefined}
            className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary"
          >
            {awardDate}
          </time>
        ) : null}
        <h2 className="mt-2 text-xl font-semibold leading-snug tracking-tight text-brand-dark">
          {award.title}
        </h2>
        {organization ? (
          <p className="mt-1 text-sm font-medium text-brand-primary">
            {organization}
          </p>
        ) : null}
        {description ? (
          <p className="mt-4 line-clamp-4 text-sm leading-7 text-ink-muted">
            {award.description}
          </p>
        ) : null}
      </div>
    </article>
  );
}

