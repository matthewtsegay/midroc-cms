import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import {
  booleanValue,
  dateValue,
  encodeSlug,
  oneOf,
  oneOfCaseInsensitive,
  paginationSchema,
  requiredText,
  serializeAllowedQuery,
  type QuerySchema,
  type SearchParams,
} from "./query";
import type {
  PaginatedResponse,
  ProjectCategory,
  ProjectDetail,
  ProjectList,
  ProjectStatus,
} from "./types";

const PROJECT_STATUSES: readonly ProjectStatus[] = [
  "PLANNED",
  "ONGOING",
  "COMPLETED",
  "SUSPENDED",
];

const PROJECT_ORDERING = [
  "-published_at",
  "published_at",
  "title",
  "category",
] as const;

const PROJECT_LIST_QUERY: QuerySchema = {
  category: (parameter, value) => requiredText(parameter, value),
  status: (parameter, value) => oneOfCaseInsensitive(parameter, value, PROJECT_STATUSES),
  featured: booleanValue,
  published_from: dateValue,
  published_to: dateValue,
  ordering: (parameter, value) =>
    value === "" ? null : oneOf(parameter, value, PROJECT_ORDERING),
  ...paginationSchema,
};

const PROJECT_CATEGORY_QUERY: QuerySchema = paginationSchema;

/** Request-scoped reader for active project categories. */
export const getProjectCategories = cache(
  async (
    params: SearchParams = {},
  ): Promise<PaginatedResponse<ProjectCategory>> =>
    apiGet<PaginatedResponse<ProjectCategory>>(
      `/v1/project-categories/${serializeAllowedQuery(params, PROJECT_CATEGORY_QUERY)}`,
    ),
);

/** Request-scoped reader for published projects and verified list filters. */
export const getProjects = cache(
  async (
    params: SearchParams = {},
  ): Promise<PaginatedResponse<ProjectList>> =>
    apiGet<PaginatedResponse<ProjectList>>(
      `/v1/projects/${serializeAllowedQuery(params, PROJECT_LIST_QUERY)}`,
    ),
);

/** Request-scoped reader for a published project by slug. */
export const getProject = cache(
  async (slug: string): Promise<ProjectDetail> =>
    apiGet<ProjectDetail>(`/v1/projects/${encodeSlug(slug)}/`),
);
