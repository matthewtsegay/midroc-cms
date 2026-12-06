import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import { ApiError } from "./errors";
import type { OfficeLocation, PaginatedResponse } from "./types";

const OFFICE_LOCATIONS_ENDPOINT = "/v1/contact/locations/";
const ALL_OFFICES_PAGE_SIZE = 50;

const getOfficeLocationsPage = cache(
  async (
    page: number,
    pageSize: number | null,
  ): Promise<PaginatedResponse<OfficeLocation>> => {
    const query =
      pageSize === null ? "" : `?page=${page}&page_size=${pageSize}`;
    return apiGet<PaginatedResponse<OfficeLocation>>(
      `${OFFICE_LOCATIONS_ENDPOINT}${query}`,
    );
  },
);

/**
 * Request-scoped reader for the paginated public office locations.
 *
 * The complete pagination envelope is preserved. Stage 5.3 only needs the
 * first page, whose backend ordering places the primary office first.
 */
export function getOfficeLocations(): Promise<PaginatedResponse<OfficeLocation>> {
  return getOfficeLocationsPage(1, null);
}

/** Retrieve every published office by following page-number requests. */
export async function getAllOfficeLocations(): Promise<OfficeLocation[]> {
  const locations: OfficeLocation[] = [];
  let page = 1;

  while (true) {
    const response = await getOfficeLocationsPage(page, ALL_OFFICES_PAGE_SIZE);
    if (
      !Number.isSafeInteger(response.count) ||
      response.count < 0 ||
      !Array.isArray(response.results) ||
      (response.next !== null && typeof response.next !== "string")
    ) {
      throw new ApiError("invalid_response");
    }

    locations.push(...response.results);
    if (response.next === null) {
      return locations;
    }

    if (page >= Math.ceil(response.count / ALL_OFFICES_PAGE_SIZE)) {
      throw new ApiError("invalid_response");
    }
    page += 1;
  }
}

/** Select the primary office, or the first available office, without reshaping it. */
export async function getPrimaryOfficeLocation(): Promise<OfficeLocation | null> {
  const { results } = await getOfficeLocations();
  return results.find((office) => office.is_primary) ?? results[0] ?? null;
}
