import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import {
  dateValue,
  encodeSlug,
  oneOf,
  paginationSchema,
  requiredText,
  serializeAllowedQuery,
  type QuerySchema,
  type SearchParams,
} from "./query";
import type {
  EmploymentType,
  JobOpeningDetail,
  JobOpeningList,
  PaginatedResponse,
} from "./types";

const EMPLOYMENT_TYPES: readonly Exclude<EmploymentType, "">[] = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
];

const CAREER_ORDERING = [
  "-published_at",
  "published_at",
  "closing_date",
  "-closing_date",
  "title",
] as const;

const CAREER_LIST_QUERY: QuerySchema = {
  department: (parameter, value) => requiredText(parameter, value),
  employment_type: (parameter, value) =>
    oneOf(parameter, value, EMPLOYMENT_TYPES),
  location: (parameter, value) => requiredText(parameter, value),
  closing_before: dateValue,
  closing_after: dateValue,
  ordering: (parameter, value) =>
    value === "" ? null : oneOf(parameter, value, CAREER_ORDERING),
  ...paginationSchema,
};

/** Request-scoped reader for open career opportunities and verified filters. */
export const getCareers = cache(
  async (
    params: SearchParams = {},
  ): Promise<PaginatedResponse<JobOpeningList>> =>
    apiGet<PaginatedResponse<JobOpeningList>>(
      `/v1/careers/${serializeAllowedQuery(params, CAREER_LIST_QUERY)}`,
    ),
);

/** Request-scoped reader for an open career opportunity by slug. */
export const getCareer = cache(
  async (slug: string): Promise<JobOpeningDetail> =>
    apiGet<JobOpeningDetail>(`/v1/careers/${encodeSlug(slug)}/`),
);
