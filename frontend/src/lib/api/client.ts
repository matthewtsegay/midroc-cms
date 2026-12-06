import "server-only";

import { getApiBaseUrl } from "./env";
import { ApiError } from "./errors";
import { joinApiUrl } from "./url";

/** Default request timeout for server-side API reads. */
export const DEFAULT_API_TIMEOUT_MS = 5_000;
/** Public CMS data is allowed to be at most one minute stale. */
export const PUBLIC_API_REVALIDATE_SECONDS = 60;

const MAX_RETRY_AFTER_MS = 24 * 60 * 60 * 1_000;

export type ApiRequestInit = Omit<RequestInit, "method" | "body"> & {
  /** Override the default timeout. Use `0` to disable it. */
  timeoutMs?: number;
};

function getRetryAfterMs(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const trimmedValue = value.trim();
  if (/^\d+$/.test(trimmedValue)) {
    const seconds = Number(trimmedValue);
    if (!Number.isFinite(seconds)) {
      return MAX_RETRY_AFTER_MS;
    }
    return Math.min(seconds * 1_000, MAX_RETRY_AFTER_MS);
  }

  const retryAt = Date.parse(trimmedValue);
  if (!Number.isFinite(retryAt)) {
    return null;
  }

  return Math.min(
    Math.max(0, retryAt - Date.now()),
    MAX_RETRY_AFTER_MS,
  );
}

/**
 * Server-side GET against the Django public API.
 *
 * Public GET responses use a bounded Next.js data cache. Pass `cache:
 * "no-store"` for reads that must always be fresh, such as health probes.
 * With `cacheComponents: true`, uncached reads must be inside a Suspense
 * boundary so the segment can stream without blocking the static shell.
 *
 * A caller-supplied `signal` is combined with the timeout signal. Failures are
 * surfaced as safe `ApiError` categories without retaining response bodies.
 */
export async function apiGet<T>(
  endpoint: string,
  init: ApiRequestInit = {},
): Promise<T> {
  const url = joinApiUrl(getApiBaseUrl(), endpoint);
  const {
    timeoutMs = DEFAULT_API_TIMEOUT_MS,
    signal,
    headers,
    cache = "force-cache",
    ...requestInit
  } = init;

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
      cache,
      ...(cache === "no-store"
        ? {}
        : { next: { revalidate: PUBLIC_API_REVALIDATE_SECONDS } }),
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });

    if (!response.ok) {
      const retryAfterMs =
        response.status === 429
          ? getRetryAfterMs(response.headers?.get("Retry-After") ?? null)
          : null;
      throw new ApiError("http", response.status, retryAfterMs);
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
