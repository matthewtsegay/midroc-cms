import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  EMPLOYMENT_TYPE_LABELS,
  formatCareerDate,
} from "@/components/careers/JobOpeningCard";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/errors";
import { getCareer } from "@/lib/api/careers";
import { ApiQueryError } from "@/lib/api/query";
import type { JobOpeningDetail } from "@/lib/api/types";

type CareerPageProps = {
  params: Promise<{ slug: string }>;
};

async function loadCareer(slug: string): Promise<JobOpeningDetail> {
  try {
    return await getCareer(slug);
  } catch (error) {
    if (
      (error instanceof ApiError &&
        error.category === "http" &&
        error.status === 404) ||
      (error instanceof ApiQueryError && error.parameter === "slug")
    ) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: CareerPageProps): Promise<Metadata> {
  const { slug } = await params;
  const career = await loadCareer(slug);
  const description = career.description.trim();

  return {
    title: career.title.trim(),
    ...(description ? { description } : {}),
  };
}

export default async function CareerPage({ params }: CareerPageProps) {
  const { slug } = await params;
  const career = await loadCareer(slug);
  const department = career.department.trim();
  const employmentType =
    EMPLOYMENT_TYPE_LABELS[career.employment_type];
  const location = career.location.trim();
  const closingDate = formatCareerDate(career.closing_date);
  const description = career.description.trim();
  const requirements = career.requirements.trim();

  return (
    <article className="flex-1">
      <header className="border-b border-line bg-white">
        <Container className="max-w-4xl py-12 sm:py-16 lg:py-20">
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-5xl">
            {career.title}
          </h1>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4 text-sm">
            {department ? (
              <div>
                <dt className="font-semibold text-ink-muted">Department</dt>
                <dd className="mt-1 text-ink">{career.department}</dd>
              </div>
            ) : null}
            {employmentType ? (
              <div>
                <dt className="font-semibold text-ink-muted">
                  Employment type
                </dt>
                <dd className="mt-1 text-ink">{employmentType}</dd>
              </div>
            ) : null}
            {location ? (
              <div>
                <dt className="font-semibold text-ink-muted">Location</dt>
                <dd className="mt-1 text-ink">{career.location}</dd>
              </div>
            ) : null}
            {closingDate ? (
              <div>
                <dt className="font-semibold text-ink-muted">Closing date</dt>
                <dd className="mt-1 text-ink">
                  <time dateTime={career.closing_date ?? undefined}>
                    {closingDate}
                  </time>
                </dd>
              </div>
            ) : null}
          </dl>
        </Container>
      </header>

      {description ? (
        <section
          aria-labelledby="career-description-heading"
          className="py-10 sm:py-14"
        >
          <Container className="max-w-4xl">
            <h2
              id="career-description-heading"
              className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
            >
              Role description
            </h2>
            <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
              {career.description}
            </p>
          </Container>
        </section>
      ) : null}

      {requirements ? (
        <section
          aria-labelledby="career-requirements-heading"
          className="border-t border-line bg-white py-10 sm:py-14"
        >
          <Container className="max-w-4xl">
            <h2
              id="career-requirements-heading"
              className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
            >
              Requirements
            </h2>
            <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
              {career.requirements}
            </p>
          </Container>
        </section>
      ) : null}
    </article>
  );
}
