import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import {
  dateValue,
  encodeSlug,
  oneOf,
  paginationSchema,
  serializeAllowedQuery,
  yearValue,
  type QuerySchema,
  type SearchParams,
} from "./query";
import type {
  NewsArticleDetail,
  NewsArticleList,
  NewsContentType,
  PaginatedResponse,
} from "./types";

const NEWS_CONTENT_TYPES: readonly NewsContentType[] = ["NEWS", "EVENT"];
const NEWS_ORDERING = ["-published_at", "published_at", "title"] as const;

const NEWS_LIST_QUERY: QuerySchema = {
  content_type: (parameter, value) =>
    oneOf(parameter, value, NEWS_CONTENT_TYPES),
  published_from: dateValue,
  published_to: dateValue,
  year: yearValue,
  ordering: (parameter, value) =>
    value === "" ? null : oneOf(parameter, value, NEWS_ORDERING),
  ...paginationSchema,
};

/** Request-scoped reader for published news and events. */
export const getNews = cache(
  async (
    params: SearchParams = {},
  ): Promise<PaginatedResponse<NewsArticleList>> =>
    apiGet<PaginatedResponse<NewsArticleList>>(
      `/v1/news/${serializeAllowedQuery(params, NEWS_LIST_QUERY)}`,
    ),
);

/** Request-scoped reader for a published news article, including its media. */
export const getNewsArticle = cache(
  async (slug: string): Promise<NewsArticleDetail> =>
    apiGet<NewsArticleDetail>(`/v1/news/${encodeSlug(slug)}/`),
);

/**
 * Request-scoped reader for latest news articles with media.
 * Fetches the list first, then fetches detail for the first N articles to get media.
 * Limited to a small number (default 3) to avoid N+1 query overhead.
 */
export const getLatestNewsWithMedia = cache(
  async (limit = 3): Promise<NewsArticleDetail[]> => {
    const list = await getNews({
      page_size: String(limit),
      ordering: "-published_at",
    });

    if (list.results.length === 0) {
      return [];
    }

    const detailPromises = list.results.slice(0, limit).map((article) =>
      getNewsArticle(article.slug).catch(() => null),
    );

    const details = await Promise.all(detailPromises);
    return details.filter((d): d is NewsArticleDetail => d !== null);
  },
);

export function calculateReadingTime(body: string): number {
  const wordsPerMinute = 200;
  const wordCount = body.trim().split(/\s+/).length;
  const minutes = Math.ceil(wordCount / wordsPerMinute);
  return Math.max(1, minutes);
}

export function formatReadingTime(minutes: number): string {
  if (minutes < 1) {
    return "< 1 min read";
  }
  return `${minutes} min read`;
}
