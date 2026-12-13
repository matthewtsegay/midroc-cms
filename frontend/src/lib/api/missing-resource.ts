import { ApiError } from "./errors";
import { ApiQueryError } from "./query";

/**
 * A missing slug-addressed resource is either a genuine backend 404 or a slug
 * rejected before the request. Other failures must keep bubbling up so route
 * error boundaries can surface them.
 */
export function isMissingResourceError(error: unknown): boolean {
  return (
    (error instanceof ApiError &&
      error.category === "http" &&
      error.status === 404) ||
    (error instanceof ApiQueryError && error.parameter === "slug")
  );
}
