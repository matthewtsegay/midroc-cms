import { NewsCard } from "@/components/shared/NewsCard";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { ApiQueryError } from "@/lib/api/query";
import type { SearchParams } from "@/lib/api/query";
import { getNews } from "@/lib/api/news";
import { NEWS_CONTENT_TYPE_LABELS } from "@/lib/news-display";
import type {
  NewsArticleList,
  NewsContentType,
  PaginatedResponse,
} from "@/lib/api/types";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "News & Media",
};

type NewsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const NEWS_QUERY_KEYS = [
  "content_type",
  "published_from",
  "published_to",
  "year",
  "ordering",
  "page",
  "page_size",
] as const;
const NEWS_FILTER_KEYS = NEWS_QUERY_KEYS.filter((key) => key !== "page");
const NEWS_ORDERING = [
  { value: null, label: "Default order" },
  { value: "-published_at", label: "Newest" },
  { value: "published_at", label: "Oldest" },
  { value: "title", label: "Title" },
] as const;
const NEWS_CONTENT_TYPES: readonly NewsContentType[] = ["NEWS", "EVENT"];

type NewsRouteParams = Record<
  string,
  string | readonly string[] | undefined
>;
type NewsFilterKey = (typeof NEWS_FILTER_KEYS)[number];
type NewsFilterOverrides = Partial<
  Record<NewsFilterKey, string | null>
>;

function getAllowedParams(params: NewsRouteParams): SearchParams {
  const allowed: Record<
    string,
    string | readonly string[] | undefined
  > = {};

  for (const key of NEWS_QUERY_KEYS) {
    const value = params[key];
    if (
      value !== undefined &&
      (value !== "" || key === "page" || key === "page_size")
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

function newsHref(
  params: NewsRouteParams,
  page: number | null,
  overrides: NewsFilterOverrides = {},
) {
  const query = new URLSearchParams();

  for (const key of NEWS_FILTER_KEYS) {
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
  return serialized ? `/news?${serialized}` : "/news";
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
        active
          ? "border-brand-primary bg-brand-primary text-white"
          : "border-line bg-white text-ink hover:border-brand-primary hover:text-brand-primary"
      }`}
    >
      {children}
    </Link>
  );
}

function NewsFilters({
  params,
}: {
  params: NewsRouteParams;
}) {
  const contentType = singleValue(params.content_type);
  const ordering = singleValue(params.ordering) || undefined;

  return (
    <div className="space-y-6">
      <nav aria-label="Filter news by content type">
        <h2 className="text-sm font-semibold text-brand-dark">Type</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li>
            <FilterLink
              href={newsHref(params, 1, { content_type: null })}
              active={!contentType}
            >
              All
            </FilterLink>
          </li>
          {NEWS_CONTENT_TYPES.map((type) => (
            <li key={type}>
              <FilterLink
                href={newsHref(params, 1, { content_type: type })}
                active={contentType === type}
              >
                {NEWS_CONTENT_TYPE_LABELS[type]}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Order news">
        <h2 className="text-sm font-semibold text-brand-dark">Order</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {NEWS_ORDERING.map((option) => (
            <li key={option.value ?? "default"}>
              <FilterLink
                href={newsHref(params, 1, { ordering: option.value })}
                active={ordering === (option.value ?? undefined)}
              >
                {option.label}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <form
        method="get"
        action="/news"
        className="grid gap-4 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:grid-cols-2 sm:p-10 lg:grid-cols-[1fr_1fr_0.7fr_auto] lg:items-end"
      >
        {(["content_type", "ordering", "page_size"] as const).map((key) => {
          const value = singleValue(params[key]);
          return value ? (
            <input key={key} type="hidden" name={key} value={value} />
          ) : null;
        })}
        <div>
          <label
            htmlFor="news-published-from"
            className="block text-sm font-medium text-brand-dark"
          >
            Published from
          </label>
          <input
            id="news-published-from"
            name="published_from"
            type="date"
            defaultValue={singleValue(params.published_from) ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="news-published-to"
            className="block text-sm font-medium text-brand-dark"
          >
            Published to
          </label>
          <input
            id="news-published-to"
            name="published_to"
            type="date"
            defaultValue={singleValue(params.published_to) ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="news-year"
            className="block text-sm font-medium text-brand-dark"
          >
            Year
          </label>
          <input
            id="news-year"
            name="year"
            type="number"
            min="1"
            max="9999"
            step="1"
            defaultValue={singleValue(params.year) ?? ""}
            className="mt-2 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
        >
          Apply filters
        </button>
      </form>
    </div>
  );
}

function NewsPagination({
  response,
  page,
  pageSize,
  params,
}: {
  response: PaginatedResponse<NewsArticleList>;
  page: number;
  pageSize: number;
  params: NewsRouteParams;
}) {
  const totalPages = Math.ceil(response.count / pageSize);
  const hasPrevious = response.previous !== null && page > 1;
  const hasNext = response.next !== null;

  return (
    <nav
      aria-label="News result pages"
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
    >
      <span aria-current="page" className="text-sm text-ink-muted">
        Page {page}
        {totalPages > 0 ? ` of ${totalPages}` : ""}
      </span>
      <div className="flex gap-3">
        {hasPrevious ? (
          <Link
            href={newsHref(params, page - 1)}
            className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center rounded-xl border border-line/70 px-4 py-2 text-sm font-semibold text-ink-muted">
            Previous
          </span>
        )}
        {hasNext ? (
          <Link
            href={newsHref(params, page + 1)}
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Next
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center rounded-xl border border-line/70 px-4 py-2 text-sm font-semibold text-ink-muted">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}

function InvalidNewsFilters() {
  return (
    <InnerPageLayout
      title="News & Media"
      parentCategory="Media"
      subtitle="Updates, announcements, and stories from across the MIDROC Investment Group."
    >
      <Container>
        <section role="alert" className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
          <p className="leading-7 text-ink-muted">
            One or more news filters are invalid. Clear them and try again.
          </p>
          <Link
            href="/news"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        </section>
      </Container>
    </InnerPageLayout>
  );
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const routeParams = await searchParams;
  const params = getAllowedParams(routeParams);

  let response: PaginatedResponse<NewsArticleList>;
  try {
    response = await getNews(params);
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidNewsFilters />;
    }
    throw error;
  }

  const page = Number(singleValue(params.page) ?? "1");
  const pageSize = Number(singleValue(params.page_size) ?? "12");

  return (
    <InnerPageLayout
      title="News & Media"
      parentCategory="Media"
      subtitle="Updates, announcements, and stories from across the MIDROC Investment Group."
    >
      <Container>
        <p className="mb-8 text-sm text-ink-muted">
          {response.count} {response.count === 1 ? "story" : "stories"}
        </p>
        <NewsFilters params={params} />
        {response.results.length > 0 ? (
          <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {response.results.map((article, index) => (
              <li
                key={`${article.slug || article.title}-${index}`}
                className="h-full"
              >
                <NewsCard article={article} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
            No news or events are available.
          </p>
        )}
        {response.count > 0 ? (
          <NewsPagination
            response={response}
            page={page}
            pageSize={pageSize}
            params={params}
          />
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}



