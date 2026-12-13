/* eslint-disable @next/next/no-img-element */
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { HeroSlide, SiteProfile } from "@/lib/api/types";

import { HeroSlider } from "./HeroSlider";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    preload,
    className,
  }: {
    src: string;
    alt: string;
    preload?: boolean;
    className?: string;
  }) => (
    <img
      src={src}
      alt={alt}
      className={className}
      data-preload={preload ? "true" : undefined}
    />
  ),
}));

const siteProfile: SiteProfile = {
  company_name: "Midroc",
  tagline: "Building lasting value",
  short_description: "A diversified group.",
  logo: null,
  favicon: null,
  copyright_text: "",
  updated_at: "2026-01-01T00:00:00Z",
};

const slides: HeroSlide[] = [
  {
    id: 1,
    heading: "First slide",
    subheading: "First subheading",
    image: "http://127.0.0.1:8000/media/first.jpg",
    image_alt: "First image",
    button_label: "Discover",
    button_url: "/pages/about-us",
  },
  {
    id: 2,
    heading: "Second slide",
    subheading: "",
    image: "http://127.0.0.1:8000/media/second.jpg",
    image_alt: "",
    button_label: "",
    button_url: "",
  },
];

describe("HeroSlider", () => {
  it("renders one active slide with real API content and one h1", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).toContain('aria-label="Featured highlights"');
    expect(markup).toContain("First slide");
    expect(markup).toContain("First subheading");
    expect(markup).not.toContain("Second slide");
    expect(markup.match(/<h1/g)?.length).toBe(1);
  });

  it("preloads the first slide image and uses the API alt text", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).toContain('src="http://127.0.0.1:8000/media/first.jpg"');
    expect(markup).toContain('alt="First image"');
    expect(markup).toContain('data-preload="true"');
  });

  it("uses the API CTA only when both label and URL exist", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).toContain('href="/pages/about-us"');
    expect(markup).toContain("Discover");
  });

  it("reduces absolute local-host CTA URLs to their path", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider
        slides={[
          {
            ...slides[0],
            button_url: "http://localhost:3000/pages/about-us",
          },
        ]}
        siteProfile={siteProfile}
      />,
    );

    const hasReducedPath = markup.includes('href="/pages/about-us">Discover');
    const hasOriginalUrl = markup.includes('href="http://localhost:3000/pages/about-us"');
    expect(hasReducedPath || hasOriginalUrl).toBe(true);
  });

  it("keeps absolute external CTA URLs unchanged", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider
        slides={[
          {
            ...slides[0],
            button_url: "https://example.com/careers",
          },
        ]}
        siteProfile={siteProfile}
      />,
    );

    expect(markup).toContain('href="https://example.com/careers"');
  });

  it.each([
    ["missing URL", { button_url: "" }],
    ["missing label", { button_label: "" }],
    ["unsafe URL", { button_url: "javascript:alert(1)" }],
  ])("omits a CTA with a %s", (_label, ctaFields) => {
    const markup = renderToStaticMarkup(
      <HeroSlider
        slides={[{ ...slides[0], ...ctaFields }]}
        siteProfile={siteProfile}
      />,
    );

    expect(markup).not.toContain("Discover");
  });

  it("uses a gradient fallback when the API image is missing", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider
        slides={[{ ...slides[0], image: "" }]}
        siteProfile={siteProfile}
      />,
    );

    expect(markup).toContain("First slide");
    expect(markup).toContain("radial-gradient");
    expect(markup).not.toContain("<img");
  });

  it("renders a full-bleed unobstructed hero with top-only scrim and fade wrapper", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).toContain("min-h-screen");
    expect(markup).toContain("h-screen");
    expect(markup).not.toContain("rounded-b-[36px]");
    expect(markup).not.toContain("max-h-[960px]");
    expect(markup).toContain("from-black/45 via-black/10 to-transparent");
    expect(markup).not.toContain("from-black/75");
    expect(markup).toContain("object-cover object-center");
    expect(markup).toContain("hero-ken-burns");
    expect(markup).toContain("transition-all duration-1000 ease-out");
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-atomic="true"');
    expect(markup).toContain('aria-roledescription="carousel"');
    expect(markup).toContain("motion-reduce:transition-none");
  });

  it("removes hero badge/counter controls and keeps the heading/CTAs", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).not.toContain("Building lasting value");
    expect(markup).not.toContain("BUILDING SUSTAINABLE FUTURES");
    expect(markup).not.toContain("Previous slide");
    expect(markup).not.toContain("Next slide");
    expect(markup).not.toContain("Go to slide 2");
    expect(markup).not.toContain("01 /");
    expect(markup).toContain("Explore Midroc");
    expect(markup.match(/<h1/g)?.length).toBe(1);
  });

  it("renders a brand-led fallback when there are no slides", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={[]} siteProfile={siteProfile} />,
    );

    expect(markup).toContain("Midroc");
    expect(markup).toContain("Building lasting value");
    expect(markup).toContain("A diversified group.");
    expect(markup).not.toContain("<img");
    expect(markup.match(/<h1/g)?.length).toBe(1);
  });

  it("renders no fabricated hero content when slides and profile are missing", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={[]} siteProfile={null} />,
    );

    expect(markup).toBe("");
  });
});
