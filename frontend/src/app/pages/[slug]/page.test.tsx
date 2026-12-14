import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ContentPageDetail, CoreValue, PaginatedResponse } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({
  getContentPage: vi.fn(),
  getOptionalContentPage: vi.fn(),
  getCoreValues: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/pages", () => ({
  getContentPage: mocks.getContentPage,
  getOptionalContentPage: mocks.getOptionalContentPage,
}));
vi.mock("@/lib/api/company", () => ({ getCoreValues: mocks.getCoreValues }));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <span data-image-src={src} data-image-alt={alt} />,
}));

import CmsPage, { generateMetadata } from "./page";

const pageFixture: ContentPageDetail = {
  title: "Our story",
  slug: "our-story",
  introduction: "A real page introduction.",
  banner_image: null,
  seo_title: "",
  seo_description: "",
  published_at: "2026-01-15T00:00:00Z",
  sections: [],
};

const coreValues: PaginatedResponse<CoreValue> = {
  count: 2,
  next: null,
  previous: null,
  results: [
    { title: "Integrity", slug: "integrity", description: "Do the right thing.", icon: "shield", display_order: 2 },
    { title: "Quality", slug: "quality", description: "Build to last.", icon: "star", display_order: 1 },
  ],
};

function pageProps(slug = "our-story") {
  return { params: Promise.resolve({ slug }) };
}

describe("CMS page detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
  });

  it("renders About Us from the real CMS page (no preset fallback)", async () => {
    mocks.getContentPage.mockResolvedValue({ ...pageFixture, slug: "about-us", title: "About Us", introduction: "Real about intro." });
    const markup = renderToStaticMarkup(await CmsPage(pageProps("about-us")));

    expect(mocks.getContentPage).toHaveBeenCalledWith("about-us");
    expect(markup).toContain("About Us");
    expect(markup).toContain("Real about intro.");
    expect(markup).not.toContain("Midroc Investment Group is a leading African investment group");
  });

  it("renders Core Values from the CoreValue API (real data)", async () => {
    mocks.getOptionalContentPage.mockResolvedValue({
      ...pageFixture,
      slug: "our-core-values",
      title: "Our Core Values",
      introduction: "Values intro from CMS.",
      sections: [],
    });
    mocks.getCoreValues.mockResolvedValue(coreValues);

    const markup = renderToStaticMarkup(await CmsPage(pageProps("core-values")));

    expect(mocks.getCoreValues).toHaveBeenCalled();
    expect(markup).toContain("Our Core Values");
    expect(markup).toContain("Quality");
    expect(markup).toContain("Integrity");
    expect(markup.indexOf("Quality")).toBeLessThan(markup.indexOf("Integrity"));
    expect(markup).not.toContain("Cost-Effectiveness");
    expect(markup).not.toContain("Social Service");
  });

  it("shows an empty state when no core values are published (no mock content)", async () => {
    mocks.getOptionalContentPage.mockResolvedValue(null);
    mocks.getCoreValues.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });

    const markup = renderToStaticMarkup(await CmsPage(pageProps("core-values")));
    expect(markup).toContain("No core values have been published yet.");
    expect(markup).not.toContain("Cost-Effectiveness");
  });

  it("renders Vision & Mission by resolving to the real CMS slug", async () => {
    mocks.getContentPage.mockResolvedValue({ ...pageFixture, slug: "our-vision-and-mission", title: "Our Vision and Mission", introduction: "Real mission intro." });
    const markup = renderToStaticMarkup(await CmsPage(pageProps("vision-mission")));

    expect(mocks.getContentPage).toHaveBeenCalledWith("our-vision-and-mission");
    expect(markup).toContain("Our Vision and Mission");
    expect(markup).toContain("Real mission intro.");
    expect(markup).not.toContain("most trusted and leading construction company, recognized for engineering excellence");
  });

  it("falls back to CMS for non-preset slugs", async () => {
    mocks.getContentPage.mockResolvedValue(pageFixture);
    const markup = renderToStaticMarkup(await CmsPage(pageProps("our-story")));
    expect(mocks.getContentPage).toHaveBeenCalledWith("our-story");
    expect(markup).toContain("Our story");
  });

  it("maps missing CMS page to notFound for non-preset slugs", async () => {
    mocks.getContentPage.mockRejectedValue(new ApiError("http", 404));
    await expect(CmsPage(pageProps("missing-page"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("uses CMS metadata for non-preset slugs", async () => {
    mocks.getContentPage.mockResolvedValue({ ...pageFixture, seo_title: "SEO title", seo_description: "SEO desc" });
    await expect(generateMetadata(pageProps("our-story"))).resolves.toEqual({ title: "SEO title", description: "SEO desc" });
  });
});