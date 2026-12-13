import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CareerApplicationForm } from "@/components/careers/CareerApplicationForm";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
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
  const employmentType = EMPLOYMENT_TYPE_LABELS[career.employment_type];
  const location = career.location.trim();
  const closingDate = formatCareerDate(career.closing_date);
  const description = career.description.trim();
  const requirements = career.requirements.trim();

  return (
    <InnerPageLayout
      title={career.title}
      breadcrumbs={[
        { label: "Careers", href: "/careers" },
        { label: career.title },
      ]}
      padded={false}
      contentClassName="bg-background"
    >
      <div className="py-10 sm:py-12 lg:py-14">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start xl:gap-10">
            <article className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-gold">
                Career opportunity
              </p>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-4xl">
                {career.title}
              </h1>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {employmentType ? (
                  <span className="inline-flex items-center rounded-full bg-brand-primary-soft px-3 py-1.5 text-xs font-semibold text-brand-primary ring-1 ring-brand-primary/10">
                    {employmentType}
                  </span>
                ) : null}
                {department ? (
                  <span className="inline-flex items-center rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-semibold text-[#8a6a12] ring-1 ring-brand-gold/20">
                    {department}
                  </span>
                ) : null}
                {location ? (
                  <span className="inline-flex items-center rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted ring-1 ring-black/5">
                    {location}
                  </span>
                ) : null}
                {closingDate ? (
                  <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-xs font-medium text-ink-muted ring-1 ring-line">
                    Deadline:{" "}
                    <time className="ml-1" dateTime={career.closing_date ?? undefined}>
                      {closingDate}
                    </time>
                  </span>
                ) : null}
              </div>

              <dl className="mt-8 grid gap-4 rounded-2xl border border-line/60 bg-surface p-5 text-sm sm:grid-cols-2">
                {department ? (
                  <div>
                    <dt className="font-semibold text-ink-muted">Department</dt>
                    <dd className="mt-1 text-ink">{career.department}</dd>
                  </div>
                ) : null}
                {employmentType ? (
                  <div>
                    <dt className="font-semibold text-ink-muted">Employment type</dt>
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

              {description ? (
                <section aria-labelledby="career-description-heading" className="mt-10">
                  <h2
                    id="career-description-heading"
                    className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
                  >
                    Role description
                  </h2>
                  <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
                    {career.description}
                  </p>
                </section>
              ) : null}

              {requirements ? (
                <section
                  aria-labelledby="career-requirements-heading"
                  className="mt-10 border-t border-line/70 pt-10"
                >
                  <h2
                    id="career-requirements-heading"
                    className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
                  >
                    Requirements
                  </h2>
                  <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
                    {career.requirements}
                  </p>
                </section>
              ) : null}
            </article>

            <aside className="lg:sticky lg:top-24" id="apply" aria-label="Apply for this role">
              <CareerApplicationForm
                jobOpeningSlug={career.slug}
                title="Apply for this Role"
                description="Submit your details and CV for this vacancy. Our recruitment team reviews applications carefully and contacts shortlisted candidates directly."
              />
            </aside>
          </div>
        </Container>
      </div>
    </InnerPageLayout>
  );
}

