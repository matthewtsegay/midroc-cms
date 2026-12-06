export type ApiErrorCategory =
  | "http"
  | "timeout"
  | "network"
  | "invalid_response";

const GENERIC_MESSAGES: Record<ApiErrorCategory, string> = {
  http: "The API request failed.",
  timeout: "The API request timed out.",
  network: "The API could not be reached.",
  invalid_response: "The API returned an invalid response.",
};

/**
 * Safe error surface for API failures.
 *
 * Raw Django response bodies and fetch error text are intentionally not
 * retained so callers can show generic messages without leaking details.
 */
export class ApiError extends Error {
  readonly category: ApiErrorCategory;
  readonly status: number | null;
  readonly retryAfterMs: number | null;

  constructor(
    category: ApiErrorCategory,
    status: number | null = null,
    retryAfterMs: number | null = null,
  ) {
    const message =
      category === "http" && status !== null
        ? `The API request failed with status ${status}.`
        : GENERIC_MESSAGES[category];

    super(message);
    this.name = "ApiError";
    this.category = category;
    this.status = status;
    this.retryAfterMs =
      category === "http" && status === 429 ? retryAfterMs : null;
  }
}
