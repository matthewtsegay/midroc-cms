import type { Metadata } from "next";
import Link from "next/link";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { ListPagination } from "@/components/shared/ListPagination";
import { SisterCompanyCard } from "@/components/shared/SisterCompanyCard";
import { Container } from "@/components/ui/Container";
import { getSisterCompanies } from "@/lib/api/company";
import { ApiQueryError } from "@/lib/api/query";
import type {
  PaginatedResponse,
  SisterCompanyList,
} from "@/lib/api/types";

export const metadata: Metadata = {
  title: "Sister Companies",
};

const PAGE_SIZE = 12;

type SisterCompaniesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function singleValue(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }
  return value?.length === 1 ? value[0] : undefined;
}

function sisterCompaniesHref(page: number) {
  return page <= 1 ? "/sister-companies" : `/sister-companies?page=${page}`;
}

function InvalidSisterCompaniesPage() {
  return (
    <InnerPageLayout
      title="Sister Companies"
      parentCategory="Corporate"
      subtitle="Discover the companies within the MIDROC Investment Group portfolio."
    >
      <Container>
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
        >
          <p className="leading-7 text-ink-muted">
            The requested sister companies page is invalid. Return to the
            first page and try again.
          </p>
          <Link
            href="/sister-companies"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Back to sister companies
          </Link>
        </section>
      </Container>
    </InnerPageLayout>
  );
}

export default async function SisterCompaniesPage({
  searchParams,
}: SisterCompaniesPageProps) {
  const params = await searchParams;
  const pageParam = singleValue(params.page);
  const query = pageParam && pageParam.trim() ? { page: pageParam } : {};

  let companies: PaginatedResponse<SisterCompanyList>;
  try {
    companies = await getSisterCompanies(query);
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidSisterCompaniesPage />;
    }
    throw error;
  }

  const page = Number(pageParam ?? "1");

  return (
    <InnerPageLayout
      title="Sister Companies"
      parentCategory="Corporate"
      subtitle="Discover the companies within the MIDROC Investment Group portfolio."
    >
      <Container>
        <p className="mb-8 text-sm text-ink-muted">
          {companies.count}{" "}
          {companies.count === 1 ? "company" : "companies"}
        </p>

        {companies.results.length > 0 ? (
          <ul
            role="list"
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {companies.results.map((company, index) => (
              <li
                key={`${company.slug || company.name}-${index}`}
                className="h-full"
              >
                <SisterCompanyCard company={company} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
            No sister companies are available yet.
          </p>
        )}

        {companies.count > 0 ? (
          <ListPagination
            label="Sister company result pages"
            page={page}
            pageSize={PAGE_SIZE}
            count={companies.count}
            hasPrevious={companies.previous !== null && page > 1}
            hasNext={companies.next !== null}
            hrefForPage={sisterCompaniesHref}
          />
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}


