import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NewsArticleDetail } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getNewsArticle: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/news", () => ({
  getNewsArticle: mocks.getNewsArticle,
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    fill,
  }: {
    src: string;
    alt: string;
    fill?: boolean;
  }) => (
    <span
      data-image-src={src}
      data-image-alt={alt}
      data-fill={fill ? "true" : undefined}
    />
  ),
}));

import NewsArticlePage, { generateMetadata } from "./page";

const article: NewsArticleDetail = {
  title: "Regional forum",
  slug: "regional-forum",
  content_type: "NEWS",
  summary: "Verified article summary.",
  published_at: "2026-11-24T09:00:00Z",
  body: "Verified article body.",
  media: [
    {
      media_type: "IMAGE",
      file: "https://api.example.test/media/news/forum.jpg",
      external_url: "",
      caption: "Caption remains visible but is not used as alt text.",
      display_order: 1,
    },
    {
      media_type: "VIDEO",
      file: null,
      external_url: "https://video.example.test/forum",
      caption: "Forum recording",
      display_order: 2,
    },
    {
      media_type: "IMAGE",
      file: null,
      external_url: "",
      caption: "",
      display_order: 3,
    },
  ],
};

function pageProps(slug = "regional-forum") {
  return { params: Promise.resolve({ slug }) };
}

async function renderPage(value: NewsArticleDetail = article) {
  mocks.getNewsArticle.mockResolvedValue(value);
  return renderToStaticMarkup(
    await NewsArticlePage(pageProps(value.slug)),
  );
}

describe("news detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders verified article fields and ordered supported media", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Regional forum");
    expect(markup).toContain("Verified article summary.");
    expect(markup).toContain("Verified article body.");
    expect(markup).toContain("24 November 2026");
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/news/forum.jpg"',
    );
    expect(markup).toContain('data-image-alt=""');
    expect(markup).toContain(
      "Caption remains visible but is not used as alt text.",
    );
    expect(markup).not.toContain(
      'data-image-alt="Caption remains visible but is not used as alt text."',
    );
    expect(markup).toContain(
      'href="https://video.example.test/forum"',
    );
    expect(markup).toContain("Forum recording");
    expect(markup).not.toContain("<iframe");
    expect(markup).not.toContain("video.example.test/embed");
    expect(markup).toContain('href="https://video.example.test/forum"');
    expect(mocks.getNewsArticle).toHaveBeenCalledWith("regional-forum");
  });

  it("omits a null image file and blank optional content", async () => {
    const markup = await renderPage({
      ...article,
      summary: "",
      body: "",
      media: [
        {
          media_type: "IMAGE",
          file: null,
          external_url: "",
          caption: "Unused caption",
          display_order: 1,
        },
        {
          media_type: "VIDEO",
          file: null,
          external_url: "",
          caption: "",
          display_order: 2,
        },
      ],
    });

    expect(markup).not.toContain("Verified article summary.");
    expect(markup).not.toContain("Verified article body.");
    expect(markup).not.toContain("Unused caption");
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("<iframe");
  });

  it("uses the visible title and summary as metadata", async () => {
    mocks.getNewsArticle.mockResolvedValue(article);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Regional forum",
      description: "Verified article summary.",
    });
  });

  it("omits description metadata when the summary is blank", async () => {
    mocks.getNewsArticle.mockResolvedValue({ ...article, summary: "" });

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Regional forum",
    });
  });

  it("maps only a genuine API 404 to notFound", async () => {
    mocks.getNewsArticle.mockRejectedValue(new ApiError("http", 404));

    await expect(
      NewsArticlePage(pageProps()),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["server error", new ApiError("http", 500)],
    ["timeout", new ApiError("timeout")],
    ["network failure", new ApiError("network")],
    ["invalid response", new ApiError("invalid_response")],
  ])("preserves a %s instead of converting it to notFound", async (_label, error) => {
    mocks.getNewsArticle.mockRejectedValue(error);

    await expect(NewsArticlePage(pageProps())).rejects.toBe(error);
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("maps reader-rejected invalid slugs to notFound", async () => {
    mocks.getNewsArticle.mockRejectedValue(
      new ApiQueryError("slug", "must not be blank"),
    );

    await expect(NewsArticlePage(pageProps(" "))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});
