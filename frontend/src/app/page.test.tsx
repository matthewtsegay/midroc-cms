import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({
  getHomePage: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/api/home", () => ({
  getHomePage: mocks.getHomePage,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

import Home from "./page";

describe("homepage API failure recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a cooldown-gated retry when the API rate limit is reached", async () => {
    mocks.getHomePage.mockRejectedValue(new ApiError("http", 429, 120_000));

    const markup = renderToStaticMarkup(await Home());

    expect(markup).toContain("The homepage is temporarily unavailable");
    expect(markup).toContain("Retry available in 2m 0s.");
    expect(markup).toContain("disabled=\"\"");
    expect(markup).not.toContain("undefined");
  });

  it("uses a fallback cooldown when the rate-limit response has no header", async () => {
    mocks.getHomePage.mockRejectedValue(new ApiError("http", 429));

    const markup = renderToStaticMarkup(await Home());

    expect(markup).toContain("Retry available in 30s.");
  });

  it("continues surfacing non-rate-limit API failures", async () => {
    const error = new ApiError("http", 503);
    mocks.getHomePage.mockRejectedValue(error);

    await expect(Home()).rejects.toBe(error);
  });
});
