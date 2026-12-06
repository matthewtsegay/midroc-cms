import { cache } from "react";

import { apiGet } from "./client";
import type { HomeResponse } from "./types";

/**
 * Request-scoped reader for the grouped homepage payload.
 *
 * `cache()` deduplicates this read within one server render; the API client
 * also applies a bounded cross-request cache to public GET responses.
 */
export const getHomePage = cache(
  async (): Promise<HomeResponse> => apiGet<HomeResponse>("/v1/home/"),
);
