import { renderToStaticMarkup } from "react-dom/server";
import { Fragment, Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  ContentPageDetail,
  ContentSection,
} from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getContentPage: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/pages", () => ({
  getContentPage: mocks.getContentPage,
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    fill,
    sizes,
    className,
  }: {
    src: string;
    alt: string;
    fill?: boolean;
    sizes?: string;
    className?: string;
  }) => (
    <span
      data-image-src={src}
      data-image-alt={alt}
      data-image-sizes={sizes}
      className={className}
      data-fill={fill ? "true" : undefined}
    />
  ),
}));

import CmsPage, { CmsPageContent, generateMetadata } from "./page";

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

function section(
  overrides: Partial<ContentSection> = {},
): ContentSection {
  return {
    heading: "Section heading",
    body: "Section body.",
    image: null,
    image_alt: "",
    layout_type: "FULL_WIDTH",
    display_order: 1,
    ...overrides,
  };
}

function pageProps(slug = "our-story") {
  return { params: Promise.resolve({ slug }) };
}

async function renderPage(page: ContentPageDetail = pageFixture) {
  mocks.getContentPage.mockResolvedValue(page);
  const element = await CmsPageContent(pageProps(page.slug));
  return renderToStaticMarkup(element);
}

describe("CMS page detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("isolates request-time page and metadata work behind Suspense", () => {
    const route = CmsPage(pageProps());

    expect(route).toMatchObject({
      type: Fragment,
      props: {
        children: [
          {
            type: Suspense,
            props: { fallback: expect.anything() },
          },
          {
            type: Suspense,
            props: { fallback: null },
          },
        ],
      },
    });
  });

  it("renders the backend title and introduction", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Our story");
    expect(markup).toContain("A real page introduction.");
  });

  it("renders multiple sections in backend order", async () => {
    const markup = await renderPage({
      ...pageFixture,
      sections: [
        section({ heading: "First section", display_order: 1 }),
        section({ heading: "Second section", display_order: 2 }),
        section({ heading: "Third section", display_order: 3 }),
      ],
    });

    const positions = [
      markup.indexOf("First section"),
      markup.indexOf("Second section"),
      markup.indexOf("Third section"),
    ];
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("handles nullable section images and omits empty optional content", async () => {
    const markup = await renderPage({
      ...pageFixture,
      introduction: "",
      sections: [
        section({ heading: "", body: "", image: null }),
        section({
          heading: "Text-only content",
          body: "Available copy.",
          image: null,
          layout_type: "TEXT_ONLY",
        }),
      ],
    });

    expect(markup).toContain("Text-only content");
    expect(markup).toContain("Available copy.");
    expect(markup).not.toContain("A real page introduction.");
    expect(markup).not.toContain("<img");
  });

  it("renders approved page images with accessible alternatives", async () => {
    const markup = await renderPage({
      ...pageFixture,
      banner_image: "https://api.example.test/media/pages/banner.jpg",
      sections: [
        section({
          heading: "Section with image",
          image: "https://api.example.test/media/pages/section.jpg",
          image_alt: "Office building viewed from the entrance",
          layout_type: "IMAGE_LEFT",
        }),
        section({
          heading: "Image without approved alt text",
          image: "https://api.example.test/media/pages/unlabelled.jpg",
          image_alt: " ",
        }),
      ],
    });

    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/pages/banner.jpg"',
    );
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/pages/section.jpg"',
    );
    expect(markup).toContain(
      'data-image-alt="Office building viewed from the entrance"',
    );
    expect(markup).toContain('data-image-src="https://api.example.test/media/pages/banner.jpg" data-image-alt=""');
    expect(markup).not.toContain("unlabelled.jpg");
  });

  it("uses backend SEO fields for metadata without replacing the visible heading", async () => {
    const page = {
      ...pageFixture,
      seo_title: "Approved SEO title",
      seo_description: "Approved SEO description.",
    };
    mocks.getContentPage.mockResolvedValue(page);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Approved SEO title",
      description: "Approved SEO description.",
    });
    const markup = await renderPage(page);
    expect(markup).toContain("<h1");
    expect(markup).toContain("Our story");
    expect(markup).not.toContain("<h1>Approved SEO title</h1>");
  });

  it("falls back to visible title and introduction when SEO fields are blank", async () => {
    mocks.getContentPage.mockResolvedValue(pageFixture);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Our story",
      description: "A real page introduction.",
    });
  });

  it("omits a blank description instead of inventing metadata", async () => {
    mocks.getContentPage.mockResolvedValue({
      ...pageFixture,
      introduction: "",
      seo_description: "",
    });

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Our story",
    });
  });

  it("maps a genuine backend 404 to notFound", async () => {
    mocks.getContentPage.mockRejectedValue(new ApiError("http", 404));

    await expect(CmsPageContent(pageProps())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["server error", new ApiError("http", 500)],
    ["timeout", new ApiError("timeout")],
    ["network failure", new ApiError("network")],
    ["invalid response", new ApiError("invalid_response")],
  ])("does not map a %s to notFound", async (_label, error) => {
    mocks.getContentPage.mockRejectedValue(error);

    await expect(CmsPageContent(pageProps())).rejects.toBe(error);
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("maps reader-rejected invalid slugs to notFound", async () => {
    mocks.getContentPage.mockRejectedValue(
      new ApiQueryError("slug", "must not be blank"),
    );

    await expect(CmsPageContent(pageProps(" "))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.getContentPage).toHaveBeenCalledWith(" ");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});
