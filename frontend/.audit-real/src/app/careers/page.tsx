import type { Metadata } from "next";
import Link from "next/link";

import { JobOpeningCard } from "@/components/careers/JobOpeningCard";
import { Container } from "@/components/ui/Container";
import { getCareers } from "@/lib/api/careers";
import { ApiQueryError } from "@/lib/api/query";
import type { SearchParams } from "@/lib/api/query";
import type {
  EmploymentType,
  JobOpeningList,
  PaginatedResponse,
} from "@/lib/api/types";

export const metadata: Metadata = {
  title: "Careers",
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
const CAREER_FILTER_KEYS = CAREER_QUERY_KEYS.filter(
  (key) => key !== "page",
);
const CAREER_OPTIONAL_FILTER_KEYS = CAREER_QUERY_KEYS.filter(
  (key) => key !== "page" && key !== "page_size",
);
const CAREER_ORDERING = [
  { value: null, label: "Default order" },
  { value: "-published_at", label: "Newest" },
  { value: "published_at", label: "Oldest" },
  { value: "closing_date", label: "Closing soon" },
  { value: "-closing_date", label: "Closing latest" },
  { value: "title", label: "Title" },
] as const;
const EMPLOYMENT_TYPES: readonly Exclude<EmploymentType, "">[] = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
];
const EMPLOYMENT_TYPE_LABELS: Record<
  Exclude<EmploymentType, "">,
  string
> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
};
const CAREER_FORM_HIDDEN_KEYS = [
  "ordering",
  "page_size",
] as const;

type CareerRouteParams = Record<
  string,
  string | readonly string[] | undefined
>;
type CareerFilterKey = (typeof CAREER_FILTER_KEYS)[number];
type CareerFilterOverrides = Partial<
  Record<CareerFilterKey, string | null>
>;

function getAllowedParams(params: CareerRouteParams): SearchParams {
  const allowed: Record<
    string,
    string | readonly string[] | undefined
  > = {};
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

function singleValue(value: string | readonly string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }
  return value?.length === 1 ? value[0] : undefined;
}

function careersHref(
  params: CareerRouteParams,
  page: number | null,
  overrides: CareerFilterOverrides = {},
) {
  const query = new URLSearchParams();
  for (const key of CAREER_FILTER_KEYS) {
    const value = Object.prototype.hasOwnProperty.call(overrides, key)
      ? overrides[key]
      : singleValue(params[key]);
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  }
  if (page !== null) {
    query.set("page", String(page));
  }
  const serialized = query.toString();
  return serialized ? `/careers?${serialized}` : "/careers";
}

function CareerFilters({ params }: { params: CareerRouteParams }) {
  const activeOrdering = singleValue(params.ordering) || undefined;

  return (
    <div className="space-y-6">
      <nav aria-label="Order career opportunities">
        <h2 className="text-sm font-semibold text-brand-dark">Order</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {CAREER_ORDERING.map((option) => (
            <li key={option.value ?? "default"}>
              <Link
                href={careersHref(params, 1, { ordering: option.value })}
                aria-current={
                  activeOrdering === (option.value ?? undefined)
                    ? "page"
                    : undefined
                }
                className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              >
                {option.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form
        method="get"
        action="/careers"
        className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {CAREER_FORM_HIDDEN_KEYS.map((key) => {
          const value = singleValue(params[key]);
          return value ? (
            <input key={key} type="hidden" name={key} value={value} />
          ) : null;
        })}
        <div>
          <label
            htmlFor="career-department"
            className="block text-sm font-medium text-brand-dark"
          >
            Department
          </label>
          <input
            id="career-department"
            type="text"
            name="department"
            defaultValue={singleValue(params.department) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="career-employment-type"
            className="block text-sm font-medium text-brand-dark"
          >
            Employment type
          </label>
          <select
            id="career-employment-type"
            name="employment_type"
            defaultValue={singleValue(params.employment_type) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            <option value="">All types</option>
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {EMPLOYMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="career-location"
            className="block text-sm font-medium text-brand-dark"
          >
            Location
          </label>
          <input
            id="career-location"
            type="text"
            name="location"
            defaultValue={singleValue(params.location) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="career-closing-before"
            className="block text-sm font-medium text-brand-dark"
          >
            Closing before
          </label>
          <input
            id="career-closing-before"
            type="date"
            name="closing_before"
            defaultValue={singleValue(params.closing_before) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="career-closing-after"
            className="block text-sm font-medium text-brand-dark"
          >
            Closing after
          </label>
          <input
            id="career-closing-after"
            type="date"
            name="closing_after"
            defaultValue={singleValue(params.closing_after) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Apply filters
          </button>
        </div>
      </form>
    </div>
  );
}

function CareerPagination({
  response,
  page,
  pageSize,
  params,
}: {
  response: PaginatedResponse<JobOpeningList>;
  page: number;
  pageSize: number;
  params: CareerRouteParams;
}) {
  const totalPages = Math.ceil(response.count / pageSize);
  const hasPrevious = response.previous !== null && page > 1;
  const hasNext = response.next !== null;
  return (
    <nav
      aria-label="Career result pages"
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
    >
      <span aria-current="page" className="text-sm text-ink-muted">
        Page {page}
        {totalPages > 0 ? ` of ${totalPages}` : ""}
      </span>
      <div className="flex gap-3">
        {hasPrevious ? (
          <Link
            href={careersHref(params, page - 1)}
            className="inline-flex min-h-11 items-center rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink-muted">
            Previous
          </span>
        )}
        {hasNext ? (
          <Link
            href={careersHref(params, page + 1)}
            className="inline-flex min-h-11 items-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Next
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink-muted">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}

function InvalidCareerFilters() {
  return (
    <article className="flex-1">
      <Container className="py-16">
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8"
        >
          <h1 className="text-3xl font-semibold tracking-tight text-brand-dark">
            Careers
          </h1>
          <p className="mt-4 leading-7 text-ink-muted">
            One or more career filters are invalid. Clear them and try again.
          </p>
          <Link
            href="/careers"
            className="mt-6 inline-flex min-h-11 items-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        </section>
      </Container>
    </article>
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

  const page = Number(singleValue(params.page) ?? "1");
  const pageSize = Number(singleValue(params.page_size) ?? "12");

  return (
    <article className="flex-1">
      <header className="border-b border-line bg-white">
        <Container className="py-12 sm:py-16">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-5xl">
            Careers
          </h1>
          <p className="mt-4 text-sm text-ink-muted">
            {response.count}{" "}
            {response.count === 1 ? "open opportunity" : "open opportunities"}
          </p>
        </Container>
      </header>

      <Container className="py-10 sm:py-14 lg:py-16">
        <CareerFilters params={params} />
        {response.results.length > 0 ? (
          <ul
            role="list"
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {response.results.map((job, index) => (
              <li
                key={`${job.slug || job.title}-${index}`}
                className="h-full"
              >
                <JobOpeningCard job={job} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 rounded-xl border border-line bg-white p-8 text-ink-muted">
            No open positions are available.
          </p>
        )}
        {response.count > 0 ? (
          <CareerPagination
            response={response}
            page={page}
            pageSize={pageSize}
            params={params}
          />
        ) : null}
      </Container>
    </article>
  );
}
