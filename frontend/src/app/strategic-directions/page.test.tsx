import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ContentPageDetail } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({
  getOptionalContentPage: vi.fn(),
}));

vi.mock("@/lib/api/pages", () => ({
  getOptionalContentPage: mocks.getOptionalContentPage,
}));

import StrategicDirectionsPage, { generateMetadata } from "./page";

const page: ContentPageDetail = {
  title: "Strategic Directions",
  slug: "strategic-directions",
  introduction: "Direction from the CMS.",
  banner_image: "",
  seo_title: "Strategic Directions SEO",
  seo_description: "Directions description.",
  published_at: "2026-01-01T00:00:00Z",
  sections: [
    {
      heading: "Expand capacity",
      body: "<p>Invest in people and equipment.</p>",
      image: "",
      image_alt: "",
      images: [],
      layout_type: "TEXT_ONLY",
      display_order: 1,
    },
  ],
};

describe("strategic directions route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders real CMS content when the page is published", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(page);
    const markup = renderToStaticMarkup(await StrategicDirectionsPage());

    expect(mocks.getOptionalContentPage).toHaveBeenCalledWith("strategic-directions");
    expect(markup).toContain("Strategic Directions");
    expect(markup).toContain("Direction from the CMS.");
    expect(markup).toContain("Expand capacity");
    expect(markup).toContain("Invest in people and equipment.");
  });

  it("shows an explicit empty state when CMS page is missing (no mock content)", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(null);
    const markup = renderToStaticMarkup(await StrategicDirectionsPage());

    expect(markup).toContain("Strategic Directions");
    expect(markup).toContain("has not been published in the CMS yet");
    expect(markup).toContain("strategic-directions");
    expect(markup).not.toContain("Our Mission");
  });

  it("uses CMS metadata when available", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(page);
    await expect(generateMetadata()).resolves.toEqual({
      title: "Strategic Directions SEO",
      description: "Directions description.",
    });
  });

  it("falls back to route title metadata when CMS page is missing", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(null);
    await expect(generateMetadata()).resolves.toEqual({ title: "Strategic Directions" });
  });

  it("does not swallow real API failures", async () => {
    const error = new ApiError("http", 500);
    mocks.getOptionalContentPage.mockRejectedValue(error);
    await expect(StrategicDirectionsPage()).rejects.toBe(error);
  });
});