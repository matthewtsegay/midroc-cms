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

import MajorGoalsPage, { generateMetadata } from "./page";

const page: ContentPageDetail = {
  title: "Our Major Goals",
  slug: "our-major-goals",
  introduction: "Strategic goals from the CMS.",
  banner_image: "",
  seo_title: "Major Goals SEO",
  seo_description: "Goals description.",
  published_at: "2026-01-01T00:00:00Z",
  sections: [
    {
      heading: "Deliver infrastructure",
      body: "<p>Build durable projects.</p>",
      image: "",
      image_alt: "",
      images: [],
      layout_type: "TEXT_ONLY",
      display_order: 1,
    },
  ],
};

describe("our major goals route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders real CMS content when the page is published", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(page);
    const markup = renderToStaticMarkup(await MajorGoalsPage());

    expect(mocks.getOptionalContentPage).toHaveBeenCalledWith("our-major-goals");
    expect(markup).toContain("Our Major Goals");
    expect(markup).toContain("Strategic goals from the CMS.");
    expect(markup).toContain("Deliver infrastructure");
    expect(markup).toContain("Build durable projects.");
  });

  it("shows an explicit empty state when CMS page is missing (no mock content)", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(null);
    const markup = renderToStaticMarkup(await MajorGoalsPage());

    expect(markup).toContain("Our Major Goals");
    expect(markup).toContain("has not been published in the CMS yet");
    expect(markup).toContain("our-major-goals");
    expect(markup).not.toContain("Vision &amp; Mission");
  });

  it("uses CMS metadata when available", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(page);
    await expect(generateMetadata()).resolves.toEqual({
      title: "Major Goals SEO",
      description: "Goals description.",
    });
  });

  it("falls back to route title metadata when CMS page is missing", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(null);
    await expect(generateMetadata()).resolves.toEqual({ title: "Our Major Goals" });
  });

  it("does not swallow real API failures", async () => {
    const error = new ApiError("http", 500);
    mocks.getOptionalContentPage.mockRejectedValue(error);
    await expect(MajorGoalsPage()).rejects.toBe(error);
  });
});