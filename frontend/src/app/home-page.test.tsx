import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type {
  CoreValue,
  HomeAboutTeaser,
  NewsArticleDetail,
  ProjectList,
} from "@/lib/api/types";

import { AboutUsSection } from "@/components/home/AboutUsSection";
import { CoreValuesSection } from "@/components/home/CoreValuesSection";
import { LatestNewsSection } from "@/components/home/LatestNewsSection";
import { ProjectsSection } from "@/components/home/ProjectsSection";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: () => null,
}));

describe("homepage composition", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src", "app", "page.tsx"),
    "utf8",
  );

  it("composes the seven sections in the approved order", () => {
    const sectionOrder = [
      "HeroSlider",
      "SloganBanner",
      "AboutUsSection",
      "ProjectsSection",
      "ParallaxDivider",
      "CoreValuesSection",
      "LatestNewsSection",
    ];

    const sectionIndexes = sectionOrder.map((name) => {
      const index = source.indexOf(`<${name}`);
      expect(index).toBeGreaterThan(-1);
      return index;
    });

    expect(sectionIndexes).toEqual([...sectionIndexes].sort((a, b) => a - b));
  });

  it("reads the homepage aggregate once and never the site-profile endpoint", () => {
    expect(source.match(/getHomePage\(/g)?.length).toBe(1);
    expect(source).not.toContain("/v1/site-profile/");
    expect(source).not.toContain("open_jobs");
  });
});

describe("nullable and empty homepage sections", () => {
  it("omits the About section when the teaser is null", () => {
    expect(renderToStaticMarkup(<AboutUsSection teaser={null} />)).toBe("");
  });

  it("uses the API About title, text, and href", () => {
    const teaser: HomeAboutTeaser = {
      title: "Who We Are",
      slug: "about-us",
      introduction: "A real introduction.",
      banner_image: null,
      href: "/pages/about-us",
    };

    const markup = renderToStaticMarkup(<AboutUsSection teaser={teaser} />);

    expect(markup).toContain("Who We Are");
    expect(markup).toContain("A real introduction.");
    expect(markup).toContain('href="/pages/about-us"');
    expect(markup).not.toContain("<img");
  });

  it("omits empty values and projects sections and omits news section when empty", () => {
    expect(renderToStaticMarkup(<CoreValuesSection values={[]} />)).toBe("");
    const emptyProjectsMarkup = renderToStaticMarkup(
      <ProjectsSection projects={[]} />,
    );
    expect(emptyProjectsMarkup).toBe("");
    const emptyNewsMarkup = renderToStaticMarkup(<LatestNewsSection articles={[]} />);
    expect(emptyNewsMarkup).toBe("");
  });
});

describe("core values section renders ValueCards with hover animations", () => {
  it("renders a grid of ValueCards with animated gold borders", () => {
    const values: CoreValue[] = Array.from({ length: 4 }, (_, index) => ({
      title: `Value ${index + 1}`,
      slug: `value-${index + 1}`,
      description: "A real value description.",
      icon: "",
      display_order: index + 1,
    }));

    const markup = renderToStaticMarkup(<CoreValuesSection values={values} />);

    // Section renders with proper structure
    expect(markup).toContain("Core Values");
    expect(markup).toContain('aria-labelledby="core-values-heading"');
    expect(markup).toContain("bg-background py-10 sm:py-14 lg:py-16");

    // Renders 4 ValueCards in a grid
    expect(markup).toContain("Value 1");
    expect(markup).toContain("Value 2");
    expect(markup).toContain("Value 3");
    expect(markup).toContain("Value 4");
    expect(markup).toContain("mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6");

    // Current Core Value card hover/focus styling (soft shadow + gold border highlight + lift)
    expect(markup).toContain("hover:border-brand-gold/60");
    expect(markup).toContain("motion-safe:hover:-translate-y-1");
    expect(markup).toContain("shadow-[0_2px_10px_rgba(15,23,42,0.03)]");
    expect(markup).toContain("hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)]");
  });
});

describe("homepage display limits", () => {
  const projects: ProjectList[] = Array.from({ length: 7 }, (_, index) => ({
    title: `Project ${index + 1}`,
    slug: `project-${index + 1}`,
    summary: "",
    category: { name: "Infrastructure", slug: "infrastructure" },
    status: "ONGOING",
    location: "",
    client: "",
    start_date: null,
    end_date: null,
    progress_percent: null,
    is_featured: true,
    published_at: "2026-01-01T00:00:00Z",
    cover_image: null,
  }));

  const articles: NewsArticleDetail[] = Array.from({ length: 6 }, (_, index) => ({
    title: `Article ${index + 1}`,
    slug: `article-${index + 1}`,
    content_type: "NEWS",
    summary: "",
    published_at: "2026-01-01T00:00:00Z",
    body: "",
    media: [],
  }));

  it("shows at most six featured projects", () => {
    const markup = renderToStaticMarkup(
      <ProjectsSection projects={projects} />,
    );

    expect(markup).toContain("Project 6");
    expect(markup).not.toContain("Project 7");
    expect(markup).toContain('href="/projects"');
    expect(markup).toContain("View All Projects");
    expect(markup).toContain('href="/projects/project-1"');
    expect(markup).not.toContain('href="/projects/project-7"');
  });

  it("shows at most three latest news articles", () => {
    const markup = renderToStaticMarkup(
      <LatestNewsSection articles={articles} />,
    );

    expect(markup).toContain("Article 3");
    expect(markup).not.toContain("Article 4");
    expect(markup).toContain('href="/news"');
    expect(markup).toContain("All articles");
    expect(markup).toContain('href="/news/article-1"');
    expect(markup).not.toContain('href="/news/article-4"');
  });
});