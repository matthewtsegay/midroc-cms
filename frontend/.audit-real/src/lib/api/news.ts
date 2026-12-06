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
