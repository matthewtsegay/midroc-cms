import { describe, expect, it } from "vitest";

import { joinApiUrl } from "./url";

describe("joinApiUrl", () => {
  it("preserves the /api base path for health", () => {
    expect(joinApiUrl("http://127.0.0.1:8000/api", "/health/")).toBe(
      "http://127.0.0.1:8000/api/health/",
    );
  });

  it("preserves the /api base path for versioned endpoints", () => {
    expect(joinApiUrl("http://127.0.0.1:8000/api", "/v1/home/")).toBe(
      "http://127.0.0.1:8000/api/v1/home/",
    );
  });

  it("normalizes a trailing slash on the base URL", () => {
    expect(joinApiUrl("http://127.0.0.1:8000/api/", "/v1/news/")).toBe(
      "http://127.0.0.1:8000/api/v1/news/",
    );
  });

  it("adds a leading slash when the endpoint omits one", () => {
    expect(joinApiUrl("http://127.0.0.1:8000/api", "v1/careers/")).toBe(
      "http://127.0.0.1:8000/api/v1/careers/",
    );
  });
});
