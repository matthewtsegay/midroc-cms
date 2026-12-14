import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import {
  encodeSlug,
  paginationSchema,
  serializeAllowedQuery,
  yearValue,
  type QuerySchema,
  type SearchParams,
} from "./query";
import type {
  Award,
  CoreValue,
  PaginatedResponse,
  SisterCompanyDetail,
  SisterCompanyList,
} from "./types";

/** The awards endpoint exposes only the optional `year` filter. */
const AWARD_LIST_QUERY: QuerySchema = {
  year: yearValue,
  ...paginationSchema,
};

const SISTER_COMPANY_LIST_QUERY: QuerySchema = paginationSchema;

const CORE_VALUE_LIST_QUERY: QuerySchema = paginationSchema;

/** Request-scoped reader for active core values. */
export const getCoreValues = cache(
  async (params: SearchParams = {}): Promise<PaginatedResponse<CoreValue>> =>
    apiGet<PaginatedResponse<CoreValue>>(
      `/v1/core-values/${serializeAllowedQuery(params, CORE_VALUE_LIST_QUERY)}`,
    ),
);

/** Request-scoped reader for published awards. */
export const getAwards = cache(
  async (params: SearchParams = {}): Promise<PaginatedResponse<Award>> =>
    apiGet<PaginatedResponse<Award>>(
      `/v1/awards/${serializeAllowedQuery(params, AWARD_LIST_QUERY)}`,
    ),
);

/** Request-scoped reader for active sister companies. */
export const getSisterCompanies = cache(
  async (
    params: SearchParams = {},
  ): Promise<PaginatedResponse<SisterCompanyList>> =>
    apiGet<PaginatedResponse<SisterCompanyList>>(
      `/v1/sister-companies/${serializeAllowedQuery(
        params,
        SISTER_COMPANY_LIST_QUERY,
      )}`,
    ),
);

/** Request-scoped reader for an active sister company by slug. */
export const getSisterCompany = cache(
  async (slug: string): Promise<SisterCompanyDetail> =>
    apiGet<SisterCompanyDetail>(
      `/v1/sister-companies/${encodeSlug(slug)}/`,
    ),
);