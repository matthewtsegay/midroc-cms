import { cache } from "react";

import { apiGet } from "./client";
import type { HomeResponse } from "./types";

/**
 * Request-scoped reader for the grouped homepage payload.
 *
 * `cache()` deduplicates this read within one server render. It does not add a
 * cross-request cache; the shared API client continues to use `no-store`.
 */
export const getHomePage = cache(
  async (): Promise<HomeResponse> => apiGet<HomeResponse>("/v1/home/"),
);
