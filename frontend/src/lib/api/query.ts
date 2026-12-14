export type SearchParamValue = string | readonly string[] | undefined;
export type SearchParams = Readonly<Record<string, SearchParamValue>>;
export type QueryValidator = (parameter: string, value: string) => string | null;
export type QuerySchema = Readonly<Record<string, QueryValidator>>;

export class ApiQueryError extends Error {
  constructor(
    readonly parameter: string,
    reason: string,
  ) {
    super(`Invalid query parameter "${parameter}": ${reason}`);
    this.name = "ApiQueryError";
  }
}

export function serializeAllowedQuery(
  params: SearchParams,
  schema: QuerySchema,
): string {
  const search = new URLSearchParams();

  for (const [parameter, validate] of Object.entries(schema)) {
    const rawValue = params[parameter];
    if (rawValue === undefined) {
      continue;
    }

    let value: string;
    if (typeof rawValue === "string") {
      value = rawValue;
    } else if (Array.isArray(rawValue) && rawValue.length === 1) {
      value = rawValue[0];
    } else {
      throw new ApiQueryError(parameter, "expected exactly one value");
    }

    const normalizedValue = validate(parameter, value);
    if (normalizedValue !== null) {
      search.set(parameter, normalizedValue);
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

export function requiredText(
  parameter: string,
  value: string,
): string {
  const normalized = value.trim();
  if (!normalized) {
    throw new ApiQueryError(parameter, "must not be blank");
  }
  return normalized;
}

export function oneOf(
  parameter: string,
  value: string,
  allowed: readonly string[],
): string {
  if (!allowed.includes(value)) {
    throw new ApiQueryError(parameter, `must be one of ${allowed.join(", ")}`);
  }
  return value;
}

export function oneOfCaseInsensitive(
  parameter: string,
  value: string,
  allowed: readonly string[],
): string {
  const normalizedValue = value.trim().toLowerCase();
  const match = allowed.find((a) => a.toLowerCase() === normalizedValue);
  if (!match) {
    throw new ApiQueryError(parameter, `must be one of ${allowed.join(", ")}`);
  }
  return match;
}

export function optionalOneOf(
  parameter: string,
  value: string,
  allowed: readonly string[],
): string | null {
  return value === "" ? null : oneOf(parameter, value, allowed);
}

export function booleanValue(parameter: string, value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") {
    return "true";
  }
  if (normalized === "false" || normalized === "0") {
    return "false";
  }
  throw new ApiQueryError(parameter, "must be true, false, 1, or 0");
}

export function dateValue(parameter: string, value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiQueryError(parameter, "must use YYYY-MM-DD format");
  }

  const year = Number(value.slice(0, 4));
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    year < 1 ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiQueryError(parameter, "must be a valid calendar date");
  }

  return value;
}

export function yearValue(parameter: string, value: string): string {
  if (!/^\d{4}$/.test(value) || Number(value) < 1) {
    throw new ApiQueryError(parameter, "must be a valid four-digit year");
  }
  return value;
}

export function positiveInteger(
  parameter: string,
  value: string,
  maximum = Number.MAX_SAFE_INTEGER,
): string {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new ApiQueryError(parameter, "must be a positive integer");
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    throw new ApiQueryError(
      parameter,
      maximum === Number.MAX_SAFE_INTEGER
        ? "exceeds the supported integer range"
        : `must not exceed ${maximum}`,
    );
  }
  return String(parsed);
}

export function encodeSlug(slug: string): string {
  if (!slug.trim()) {
    throw new ApiQueryError("slug", "must not be blank");
  }

  try {
    return encodeURIComponent(slug);
  } catch (error) {
    if (error instanceof URIError) {
      throw new ApiQueryError("slug", "must be valid Unicode");
    }
    throw error;
  }
}

export const paginationSchema: QuerySchema = {
  page: (parameter, value) => positiveInteger(parameter, value),
  page_size: (parameter, value) => positiveInteger(parameter, value, 50),
};
