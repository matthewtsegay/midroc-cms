import type { Metadata } from "next";
import Link from "next/link";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { AwardCard } from "@/components/shared/AwardCard";
import { ListPagination } from "@/components/shared/ListPagination";
import { Container } from "@/components/ui/Container";
import { getAwards } from "@/lib/api/company";
import { ApiQueryError } from "@/lib/api/query";
import type { PaginatedResponse } from "@/lib/api/types";
import type { Award } from "@/lib/api/types";

export const metadata: Metadata = {
  title: "Awards",
};

const PAGE_SIZE = 12;

type AwardsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function singleValue(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }
  return value?.length === 1 ? value[0] : undefined;
}

function awardsHref(page: number) {
  return page <= 1 ? "/awards" : `/awards?page=${page}`;
}

function InvalidAwardsPage() {
  return (
    <InnerPageLayout
      title="Awards"
      parentCategory="Corporate"
      subtitle="Recognition and milestones that reflect our commitment to excellence."
    >
      <Container>
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
        >
          <p className="leading-7 text-ink-muted">
            The requested awards page is invalid. Return to the first page and
            try again.
          </p>
          <Link
            href="/awards"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Back to awards
          </Link>
        </section>
      </Container>
    </InnerPageLayout>
  );
}

export default async function AwardsPage({
  searchParams,
}: AwardsPageProps) {
  const params = await searchParams;
  const pageParam = singleValue(params.page);
  const query = pageParam && pageParam.trim() ? { page: pageParam } : {};

  let awards: PaginatedResponse<Award>;
  try {
    awards = await getAwards(query);
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidAwardsPage />;
    }
    throw error;
  }

  const page = Number(pageParam ?? "1");

  return (
    <InnerPageLayout
      title="Awards"
      parentCategory="Corporate"
      subtitle="Recognition and milestones that reflect our commitment to excellence."
    >
      <Container>
        <p className="mb-8 text-sm text-ink-muted">
          {awards.count} {awards.count === 1 ? "award" : "awards"}
        </p>

        {awards.results.length > 0 ? (
          <ul
            role="list"
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {awards.results.map((award, index) => (
              <li
                key={`${award.title}-${award.display_order}-${index}`}
                className="h-full"
              >
                <AwardCard award={award} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
            No awards have been published yet.
          </p>
        )}

        {awards.count > 0 ? (
          <ListPagination
            label="Award result pages"
            page={page}
            pageSize={PAGE_SIZE}
            count={awards.count}
            hasPrevious={awards.previous !== null && page > 1}
            hasNext={awards.next !== null}
            hrefForPage={awardsHref}
          />
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}

