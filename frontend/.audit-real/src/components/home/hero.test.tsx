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
  }: {
    src: string;
    alt: string;
    preload?: boolean;
  }) => (
    <img
      src={src}
      alt={alt}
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
  it("renders one active slide with a single h1", () => {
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

  it("omits a partial CTA", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider
        slides={[{ ...slides[0], button_url: "" }]}
        siteProfile={siteProfile}
      />,
    );

    expect(markup).not.toContain("Discover");
  });

  it("provides accessible manual controls and current-slide state", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={slides} siteProfile={siteProfile} />,
    );

    expect(markup).toContain('aria-label="Previous slide"');
    expect(markup).toContain('aria-label="Next slide"');
    expect(markup).toContain('aria-label="Go to slide 1"');
    expect(markup).toContain('aria-label="Go to slide 2"');
    expect(markup).toContain('aria-current="true"');
  });

  it("hides redundant controls for a single slide", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={[slides[0]]} siteProfile={siteProfile} />,
    );

    expect(markup).not.toContain('aria-label="Previous slide"');
    expect(markup).not.toContain('aria-label="Next slide"');
    expect(markup).not.toContain('aria-label="Go to slide 2"');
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

  it("renders a compact text-only panel when the profile is null", () => {
    const markup = renderToStaticMarkup(
      <HeroSlider slides={[]} siteProfile={null} />,
    );

    expect(markup).toContain("Midroc");
    expect(markup).not.toContain("Building lasting value");
    expect(markup.match(/<h1/g)?.length).toBe(1);
  });
});
