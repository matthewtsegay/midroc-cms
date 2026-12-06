import "server-only";

import { getApiBaseUrl } from "./env";
import { ApiError } from "./errors";
import { joinApiUrl } from "./url";

/** Default request timeout for server-side API reads. */
export const DEFAULT_API_TIMEOUT_MS = 5_000;

export type ApiRequestInit = Omit<RequestInit, "method" | "body"> & {
  /** Override the default timeout. Use `0` to disable it. */
  timeoutMs?: number;
};

/**
 * Server-side GET against the Django public API.
 *
 * Uses `cache: "no-store"` (no caching strategy in Stage 5.2). With
 * `cacheComponents: true`, callers that perform uncached reads must place
 * them inside a Suspense boundary (for example route `loading.tsx`) so the
 * segment can stream without blocking the static shell.
 *
 * A caller-supplied `signal` is combined with the timeout signal. Failures are
 * surfaced as safe `ApiError` categories without retaining response bodies.
 */
export async function apiGet<T>(
  endpoint: string,
  init: ApiRequestInit = {},
): Promise<T> {
  const url = joinApiUrl(getApiBaseUrl(), endpoint);
  const { timeoutMs = DEFAULT_API_TIMEOUT_MS, signal, headers, ...requestInit } =
    init;

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : undefined;

  const abortFromCaller = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", abortFromCaller, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      ...requestInit,
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });

    if (!response.ok) {
      throw new ApiError("http", response.status);
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError("invalid_response");
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError("timeout");
    }

    throw new ApiError("network");
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }

    if (signal) {
      signal.removeEventListener("abort", abortFromCaller);
    }
  }
}
