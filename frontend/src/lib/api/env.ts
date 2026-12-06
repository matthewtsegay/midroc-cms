const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

type ApiEnvironment = {
  [key: string]: string | undefined;
  DJANGO_API_BASE_URL?: string;
  DJANGO_ADMIN_URL?: string;
};

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return LOCAL_HOSTS.has(host);
}

function normalizeApiPath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/**
 * Resolve and validate the server-only `DJANGO_API_BASE_URL`.
 *
 * Expected form: `http://127.0.0.1:8000/api` (path must end with `/api`).
 * HTTP is allowed only for local hosts; non-local hosts require HTTPS.
 */
export function getApiBaseUrl(
  env: ApiEnvironment = process.env,
): string {
  const raw = env.DJANGO_API_BASE_URL?.trim();

  if (!raw) {
    throw new Error("DJANGO_API_BASE_URL is not configured");
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("DJANGO_API_BASE_URL is not a valid URL");
  }

  const path = normalizeApiPath(parsed.pathname);
  if (!path.endsWith("/api")) {
    throw new Error("DJANGO_API_BASE_URL must end with the `/api` path prefix");
  }

  const local = isLocalHostname(parsed.hostname);
  if (!local && parsed.protocol !== "https:") {
    throw new Error("DJANGO_API_BASE_URL must use HTTPS for non-local hosts");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("DJANGO_API_BASE_URL must use http or https");
  }

  // Canonical base without trailing slash for joinApiUrl.
  parsed.pathname = path;
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString().replace(/\/+$/, "");
}

/**
 * Resolve the Django admin URL from DJANGO_API_BASE_URL or DJANGO_ADMIN_URL.
 *
 * If DJANGO_ADMIN_URL is explicitly set, use it.
 * Otherwise, derive it from DJANGO_API_BASE_URL by replacing `/api` with `/admin/`.
 * For example: `http://127.0.0.1:8000/api` -> `http://127.0.0.1:8000/admin/`
 */
export function getDjangoAdminUrl(
  env: ApiEnvironment = process.env,
): string {
  const explicitAdminUrl = env.DJANGO_ADMIN_URL?.trim();
  if (explicitAdminUrl) {
    return explicitAdminUrl.replace(/\/+$/, "") + "/";
  }

  const apiBaseUrl = getApiBaseUrl(env);
  const parsed = new URL(apiBaseUrl);
  // Replace /api path with /admin/
  parsed.pathname = "/admin/";
  return parsed.toString();
}
