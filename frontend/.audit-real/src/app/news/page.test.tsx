import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  NewsArticleList,
  PaginatedResponse,
} from "@/lib/api/types";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getNews: vi.fn(),
}));

vi.mock("@/lib/api/news", () => ({
  getNews: mocks.getNews,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import NewsPage from "./page";

const article: NewsArticleList = {
  title: "Regional forum",
  slug: "regional-forum",
  content_type: "NEWS",
  summary: "A verified event summary.",
  published_at: "2026-11-24T09:00:00Z",
};

const paginated = (
  results: NewsArticleList[],
  overrides: Partial<PaginatedResponse<NewsArticleList>> = {},
): PaginatedResponse<NewsArticleList> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

function extractHref(markup: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return markup
    .match(new RegExp(`<a href="([^"]*)"[^>]*>${escaped}</a>`))?.[1]
    ?.replace(/&amp;/g, "&");
}

async function renderListing({
  params = {},
  results = [article],
  response,
}: {
  params?: Record<string, string | string[] | undefined>;
  results?: NewsArticleList[];
  response?: PaginatedResponse<NewsArticleList>;
} = {}) {
  mocks.getNews.mockResolvedValue(response ?? paginated(results));
  const element = await NewsPage({
    searchParams: Promise.resolve(params),
  });
  return renderToStaticMarkup(element);
}

describe("news listing route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders text-only news items with real detail links", async () => {
    const markup = await renderListing();

    expect(markup).toContain("<h1");
    expect(markup).toContain("News &amp; Media");
    expect(markup).toContain("Regional forum");
    expect(markup).toContain("A verified event summary.");
    expect(markup).toContain('href="/news/regional-forum"');
    expect(markup).not.toContain("<img");
    expect(mocks.getNews).toHaveBeenCalledWith({});
  });

  it("renders an empty state without fabricated article cards", async () => {
    const markup = await renderListing({ results: [] });

    expect(markup).toContain("No news or events are available.");
    expect(markup).not.toContain("Regional forum");
  });

  it("preserves only approved filters in API requests and pagination links", async () => {
    const markup = await renderListing({
      params: {
        content_type: "EVENT",
        published_from: "2026-01-01",
        published_to: "2026-06-30",
        year: "2026",
        ordering: "title",
        page: "2",
        page_size: "24",
        tracking: "discard-me",
      },
      response: paginated([article], {
        count: 100,
        next: "https://untrusted.example.test/news/?page=99",
        previous: "https://untrusted.example.test/news/?page=1",
      }),
    });

    expect(mocks.getNews).toHaveBeenCalledWith({
      content_type: "EVENT",
      published_from: "2026-01-01",
      published_to: "2026-06-30",
      year: "2026",
      ordering: "title",
      page: "2",
      page_size: "24",
    });
    expect(extractHref(markup, "News")).toBe(
      "/news?content_type=NEWS&published_from=2026-01-01&published_to=2026-06-30&year=2026&ordering=title&page_size=24&page=1",
    );
    expect(extractHref(markup, "Next")).toBe(
      "/news?content_type=EVENT&published_from=2026-01-01&published_to=2026-06-30&year=2026&ordering=title&page_size=24&page=3",
    );
    expect(markup).toContain("Page 2 of 5");
    expect(markup).not.toContain("untrusted.example.test");
    expect(markup).not.toContain("discard-me");
  });

  it("shows a safe invalid-filter state without exposing validator details", async () => {
    mocks.getNews.mockRejectedValue(
      new ApiQueryError("year", "must be a four-digit year"),
    );
    const markup = renderToStaticMarkup(
      await NewsPage({
        searchParams: Promise.resolve({ year: "bad" }),
      }),
    );

    expect(markup).toContain("One or more news filters are invalid.");
    expect(markup).toContain('href="/news"');
    expect(markup).not.toContain("must be a four-digit year");
  });
});
