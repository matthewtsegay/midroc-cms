import { apiGet } from "./client";
import type { HealthResponse } from "./types";

/** `GET /api/health/` — replaces the former `/api-test` client probe. */
export function getHealth(): Promise<HealthResponse> {
  return apiGet<HealthResponse>("/health/", { cache: "no-store" });
}
