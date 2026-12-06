import { afterEach, describe, expect, it } from "vitest";

import { getApiBaseUrl } from "./env";

describe("getApiBaseUrl", () => {
  afterEach(() => {
    delete process.env.DJANGO_API_BASE_URL;
  });

  it("throws when DJANGO_API_BASE_URL is missing", () => {
    delete process.env.DJANGO_API_BASE_URL;
    expect(() => getApiBaseUrl({})).toThrow(
      "DJANGO_API_BASE_URL is not configured",
    );
  });

  it("accepts local HTTP URLs ending with /api", () => {
    expect(
      getApiBaseUrl({ DJANGO_API_BASE_URL: "http://127.0.0.1:8000/api" }),
    ).toBe("http://127.0.0.1:8000/api");
  });

  it("accepts localhost with a trailing slash", () => {
    expect(
      getApiBaseUrl({ DJANGO_API_BASE_URL: "http://localhost:8000/api/" }),
    ).toBe("http://localhost:8000/api");
  });

  it("rejects non-local HTTP URLs", () => {
    expect(() =>
      getApiBaseUrl({
        DJANGO_API_BASE_URL: "http://api.example.com/api",
      }),
    ).toThrow("must use HTTPS for non-local hosts");
  });

  it("accepts non-local HTTPS URLs ending with /api", () => {
    expect(
      getApiBaseUrl({
        DJANGO_API_BASE_URL: "https://api.example.com/api",
      }),
    ).toBe("https://api.example.com/api");
  });

  it("rejects URLs that do not end with /api", () => {
    expect(() =>
      getApiBaseUrl({
        DJANGO_API_BASE_URL: "http://127.0.0.1:8000",
      }),
    ).toThrow("must end with the `/api` path prefix");
  });

  it("rejects invalid URLs", () => {
    expect(() =>
      getApiBaseUrl({ DJANGO_API_BASE_URL: "not-a-url" }),
    ).toThrow("not a valid URL");
  });
});
