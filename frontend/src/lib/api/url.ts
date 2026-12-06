/**
 * Join an API base URL with an endpoint path without dropping the `/api` prefix.
 *
 * Do not use `new URL("/absolute", base)` — absolute paths replace the base path.
 */
export function joinApiUrl(base: string, endpoint: string): string {
  const normalizedBase = base.replace(/\/+$/, "");
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;
  return `${normalizedBase}${normalizedEndpoint}`;
}
