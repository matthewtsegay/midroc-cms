import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  PaginatedResponse,
  SisterCompanyList,
} from "@/lib/api/types";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getSisterCompanies: vi.fn(),
}));

vi.mock("@/lib/api/company", () => ({
  getSisterCompanies: mocks.getSisterCompanies,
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

import SisterCompaniesPage from "./page";

const company: SisterCompanyList = {
  name: "Midroc Energy",
  slug: "midroc-energy",
  description: "A verified company description.",
  logo: "https://api.example.test/media/companies/logo.png",
  website_url: "https://energy.example.test",
  display_order: 1,
};

const paginated = (
  results: SisterCompanyList[],
  overrides: Partial<PaginatedResponse<SisterCompanyList>> = {},
): PaginatedResponse<SisterCompanyList> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

async function renderPage({
  params = {},
  response = paginated([company]),
}: {
  params?: Record<string, string | string[] | undefined>;
  response?: PaginatedResponse<SisterCompanyList>;
} = {}) {
  mocks.getSisterCompanies.mockResolvedValue(response);
  const element = await SisterCompaniesPage({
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

describe("sister companies listing route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders active sister companies with detail links", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Sister Companies");
    expect(markup).toContain("Midroc Energy");
    expect(markup).toContain("A verified company description.");
    expect(markup).toContain('href="/sister-companies/midroc-energy"');
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/companies/logo.png"',
    );
    expect(markup).toContain('data-image-alt="Midroc Energy logo"');
    expect(mocks.getSisterCompanies).toHaveBeenCalledWith({});
  });

  it("shows a clear empty state when no companies are active", async () => {
    const markup = await renderPage({
      response: paginated([]),
    });

    expect(markup).toContain("No sister companies are available yet.");
    expect(markup).not.toContain("Midroc Energy");
  });

  it("paginates using trusted page links", async () => {
    const markup = await renderPage({
      params: { page: "2" },
      response: paginated([company], {
        count: 25,
        next: "https://untrusted.example.test/companies/?page=3",
        previous: "https://untrusted.example.test/companies/?page=1",
      }),
    });

    expect(mocks.getSisterCompanies).toHaveBeenCalledWith({ page: "2" });
    expect(markup).toContain("Page 2 of 3");
    expect(extractHref(markup, "Previous")).toBe("/sister-companies");
    expect(extractHref(markup, "Next")).toBe("/sister-companies?page=3");
    expect(markup).not.toContain("untrusted.example.test");
  });

  it("renders a safe invalid-page state", async () => {
    mocks.getSisterCompanies.mockRejectedValue(
      new ApiQueryError("page", "must be a positive integer"),
    );

    const markup = renderToStaticMarkup(
      await SisterCompaniesPage({
        searchParams: Promise.resolve({ page: "not-a-number" }),
      }),
    );

    expect(markup).toContain(
      "The requested sister companies page is invalid.",
    );
    expect(markup).toContain('href="/sister-companies"');
    expect(markup).not.toContain("must be a positive integer");
  });

  it("does not link a company when its backend slug is blank", async () => {
    const markup = await renderPage({
      response: paginated([{ ...company, slug: "" }]),
    });

    expect(markup).toContain("Midroc Energy");
    expect(markup).not.toContain('href="/sister-companies/"');
  });
});
