import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentPageDetail } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({
  getContentPage: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/pages", () => ({ getContentPage: mocks.getContentPage }));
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

function pageProps(slug = "our-story") {
  return { params: Promise.resolve({ slug }) };
}

describe("CMS page detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
  });

  it("renders official About Us preset content", async () => {
    const markup = renderToStaticMarkup(await CmsPage(pageProps("about-us")));
    expect(markup).toContain("About Us");
    expect(markup).toContain("About the Organization");
    expect(markup).toContain("Midroc Construction Ethiopia PLC");
    expect(markup).toContain("Midroc Investment Group");
    expect(markup).toContain("28+ years");
    expect(markup).toContain("October 22, 1993");
    expect(markup).toContain("830,790,000+ ETB");
    expect(markup).toContain("Sheraton Addis Hotel");
    expect(markup).toContain("Amudi Plaza");
    expect(markup).toContain("Nani Building");
  });

  it("renders all 8 official core values", async () => {
    const markup = renderToStaticMarkup(await CmsPage(pageProps("core-values")));
    const values = ["Quality","Cost-Effectiveness","Efficiency","Integrity","Transparency and Accountability","Teamwork","Environmental Care and Safety","Social Service"];
    for (const v of values) expect(markup).toContain(v);
    for (const n of ["01","02","03","04","05","06","07","08"]) expect(markup).toContain(n);
  });

  it("renders exact Vision & Mission statements and delivery pillars", async () => {
    const markup = renderToStaticMarkup(await CmsPage(pageProps("vision-mission")));
    expect(markup).toContain("Our Mission");
    expect(markup).toContain("Our Vision");
    expect(markup).toContain("To provide high-quality construction services in roads, bridges, dams, large buildings, and stadiums, while producing and supplying concrete and asphalt products that meet the highest standards of safety, durability, and client satisfaction.");
    expect(markup).toContain("To be Ethiopia&#x27;s most trusted and leading construction company, recognized for engineering excellence, reliable delivery, and meaningful contribution to national infrastructure and economic development.");
    expect(markup).toContain("Roads, Bridges &amp; Dams");
    expect(markup).toContain("Large Buildings &amp; Stadiums");
    expect(markup).toContain("Concrete &amp; Asphalt Production Supplies");
  });

  it("falls back to CMS for non-preset slugs", async () => {
    mocks.getContentPage.mockResolvedValue(pageFixture);
    const markup = renderToStaticMarkup(await CmsPage(pageProps("our-story")));
    expect(mocks.getContentPage).toHaveBeenCalledWith("our-story");
    expect(markup).toContain("Our story");
    expect(markup).toContain("A real page introduction.");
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
