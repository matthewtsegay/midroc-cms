import Link from "next/link";
﻿import type { Metadata } from "next";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { getCareers } from "@/lib/api/careers";
import { ApiQueryError } from "@/lib/api/query";
import type { SearchParams } from "@/lib/api/query";
import type { JobOpeningList, PaginatedResponse } from "@/lib/api/types";
import { CareersPageClient } from "./CareersPageClient";

export const metadata: Metadata = {
  title: "Careers",
  description:
    "Explore career opportunities at Midroc and join a team building Ethiopia's future.",
};

type CareersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const CAREER_QUERY_KEYS = [
  "department",
  "employment_type",
  "location",
  "closing_before",
  "closing_after",
  "ordering",
  "page",
  "page_size",
] as const;
const CAREER_OPTIONAL_FILTER_KEYS = CAREER_QUERY_KEYS.filter(
  (key) => key !== "page" && key !== "page_size",
);

function getAllowedParams(
  params: Record<string, string | string[] | undefined>,
): SearchParams {
  const allowed: Record<string, string | readonly string[] | undefined> = {};
  for (const key of CAREER_QUERY_KEYS) {
    const value = params[key];
    if (
      value !== undefined &&
      !(
        CAREER_OPTIONAL_FILTER_KEYS.includes(
          key as (typeof CAREER_OPTIONAL_FILTER_KEYS)[number],
        ) && value === ""
      )
    ) {
      allowed[key] = value;
    }
  }
  return allowed;
}

function InvalidCareerFilters() {
  return (
    <InnerPageLayout
      title="Careers"
      parentCategory="Company"
      subtitle="Build your career with purpose and contribute to work that matters."
    >
      <Container>
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
        >
          <p className="leading-7 text-ink-muted">
            One or more career filters are invalid. Clear them and try again.
          </p>
          <Link
            href="/careers"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        </section>
      </Container>
    </InnerPageLayout>
  );
}

export default async function CareersPage({ searchParams }: CareersPageProps) {
  const routeParams = await searchParams;
  const params = getAllowedParams(routeParams);

  let response: PaginatedResponse<JobOpeningList>;
  try {
    response = await getCareers(params);
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidCareerFilters />;
    }
    throw error;
  }

  return <CareersPageClient jobs={response.results} />;
}
