import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Award, PaginatedResponse } from "@/lib/api/types";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getAwards: vi.fn(),
}));

vi.mock("@/lib/api/company", () => ({
  getAwards: mocks.getAwards,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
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

import AwardsPage from "./page";

const award: Award = {
  title: "Excellence award",
  issuing_organization: "Industry body",
  description: "A verified award description.",
  award_date: "2025-05-10",
  image: "https://api.example.test/media/awards/award.jpg",
  display_order: 1,
};

const paginated = (
  results: Award[],
  overrides: Partial<PaginatedResponse<Award>> = {},
): PaginatedResponse<Award> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

async function renderPage({
  params = {},
  response = paginated([award]),
}: {
  params?: Record<string, string | string[] | undefined>;
  response?: PaginatedResponse<Award>;
} = {}) {
  mocks.getAwards.mockResolvedValue(response);
  const element = await AwardsPage({
    searchParams: Promise.resolve(params),
  });
  return renderToStaticMarkup(element);
}

function extractHref(markup: string, label: string) {
  const match = markup.match(
    new RegExp(`<a href="([^"]*)"[^>]*>${label}</a>`),
  );
  return match?.[1].replace(/&amp;/g, "&");
}

describe("awards listing route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders published awards with real fields", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Awards");
    expect(markup).toContain("Excellence award");
    expect(markup).toContain("Industry body");
    expect(markup).toContain("A verified award description.");
    expect(markup).toContain("10 May 2025");
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/awards/award.jpg"',
    );
    expect(mocks.getAwards).toHaveBeenCalledWith({});
  });

  it("shows a clear empty state when no awards are published", async () => {
    const markup = await renderPage({
      response: paginated([]),
    });

    expect(markup).toContain("No awards have been published yet.");
    expect(markup).not.toContain("Excellence award");
  });

  it("paginates using trusted page links", async () => {
    const markup = await renderPage({
      params: { page: "2" },
      response: paginated([award], {
        count: 25,
        next: "https://untrusted.example.test/awards/?page=3",
        previous: "https://untrusted.example.test/awards/?page=1",
      }),
    });

    expect(mocks.getAwards).toHaveBeenCalledWith({ page: "2" });
    expect(markup).toContain("Page 2 of 3");
    expect(extractHref(markup, "Previous")).toBe("/awards");
    expect(extractHref(markup, "Next")).toBe("/awards?page=3");
    expect(markup).not.toContain("untrusted.example.test");
  });

  it("renders a safe invalid-page state", async () => {
    mocks.getAwards.mockRejectedValue(
      new ApiQueryError("page", "must be a positive integer"),
    );

    const markup = renderToStaticMarkup(
      await AwardsPage({
        searchParams: Promise.resolve({ page: "not-a-number" }),
      }),
    );

    expect(markup).toContain("The requested awards page is invalid.");
    expect(markup).toContain('href="/awards"');
    expect(markup).not.toContain("must be a positive integer");
  });
});
