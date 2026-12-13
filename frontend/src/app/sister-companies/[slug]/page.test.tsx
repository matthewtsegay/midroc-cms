import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SisterCompanyDetail } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getSisterCompany: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/company", () => ({
  getSisterCompany: mocks.getSisterCompany,
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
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

import SisterCompanyPage, { generateMetadata } from "./page";

const company: SisterCompanyDetail = {
  name: "Midroc Energy",
  slug: "midroc-energy",
  description: "A verified company description.",
  logo: "https://api.example.test/media/companies/logo.png",
  banner_image: "https://api.example.test/media/companies/banner.jpg",
  website_url: "https://energy.example.test",
  seo_title: "",
  seo_description: "",
  display_order: 1,
  sections: [
    {
      heading: "Company overview",
      body: "Verified section copy.",
      image: "https://api.example.test/media/companies/section.jpg",
      image_alt: "Power plant at sunrise",
      layout_type: "IMAGE_LEFT",
      display_order: 1,
    },
  ],
};

function pageProps(slug = "midroc-energy") {
  return { params: Promise.resolve({ slug }) };
}

async function renderPage(value: SisterCompanyDetail = company) {
  mocks.getSisterCompany.mockResolvedValue(value);
  const element = await SisterCompanyPage(pageProps());
  return renderToStaticMarkup(element);
}

describe("sister company detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  it("renders the company, website link, and published sections", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Midroc Energy");
    expect(markup).toContain("A verified company description.");
    expect(markup).toContain('href="https://energy.example.test"');
    expect(markup).toContain("Company overview");
    expect(markup).toContain("Verified section copy.");
    expect(markup).toContain('href="/sister-companies"');
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/companies/section.jpg"',
    );
    expect(markup).toContain('data-image-alt="Power plant at sunrise"');
    expect(markup).toContain(
      'data-image-src="https://api.example.test/media/companies/logo.png"',
    );
    expect(markup).toContain('data-image-alt="Midroc Energy logo"');
  });

  it("uses backend SEO fields for metadata", async () => {
    mocks.getSisterCompany.mockResolvedValue({
      ...company,
      seo_title: "Approved company SEO title",
      seo_description: "Approved company SEO description.",
    });

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Approved company SEO title",
      description: "Approved company SEO description.",
    });
  });

  it("falls back to company name and description when SEO fields are blank", async () => {
    mocks.getSisterCompany.mockResolvedValue(company);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Midroc Energy",
      description: "A verified company description.",
    });
  });

  it("maps a genuine backend 404 to notFound", async () => {
    mocks.getSisterCompany.mockRejectedValue(new ApiError("http", 404));

    await expect(SisterCompanyPage(pageProps())).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("maps reader-rejected invalid slugs to notFound", async () => {
    mocks.getSisterCompany.mockRejectedValue(
      new ApiQueryError("slug", "must not be blank"),
    );

    await expect(SisterCompanyPage(pageProps(" "))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.getSisterCompany).toHaveBeenCalledWith(" ");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("does not mask server failures as notFound", async () => {
    mocks.getSisterCompany.mockRejectedValue(new ApiError("http", 500));

    await expect(SisterCompanyPage(pageProps())).rejects.toMatchObject({
      category: "http",
      status: 500,
    });
    expect(mocks.notFound).not.toHaveBeenCalled();
  });
});
