/* eslint-disable @next/next/no-img-element */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type {
  CoreValue,
  NewsArticleDetail,
  ProjectList,
} from "@/lib/api/types";

import {
  NEWS_CONTENT_TYPE_LABELS,
  formatPublishedDate,
} from "@/lib/news-display";

import { NewsCard } from "./NewsCard";
import { PROJECT_STATUS_LABELS, ProjectCard } from "./ProjectCard";
import { ValueCard } from "./ValueCard";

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

const project: ProjectList = {
  title: "Regional bridge",
  slug: "regional-bridge",
  summary: "A real project summary.",
  category: { name: "Infrastructure", slug: "infrastructure" },
  status: "ONGOING",
  location: "Addis Ababa",
  client: "",
  start_date: null,
  end_date: null,
  progress_percent: null,
  is_featured: true,
  published_at: "2026-01-01T00:00:00Z",
  cover_image: {
    image: "http://127.0.0.1:8000/media/project.jpg",
    alt_text: "Bridge at sunrise",
    caption: "",
    is_cover: true,
    display_order: 1,
  },
};

const article: NewsArticleDetail = {
  title: "Community event",
  slug: "community-event",
  content_type: "EVENT",
  summary: "A real article summary.",
  published_at: "2026-11-05T09:00:00Z",
  body: "Full article body content here.",
  media: [],
};

const value: CoreValue = {
  title: "Integrity",
  slug: "integrity",
  description: "A real value description.",
  icon: "rocket-launch",
  display_order: 1,
};

describe("ProjectCard", () => {
  it("renders a full-image card that links real project content to its detail route", () => {
    const markup = renderToStaticMarkup(<ProjectCard project={project} />);

    expect(markup).toContain("Regional bridge");
    expect(markup).toContain("A real project summary.");
    expect(markup).toContain("Read More");
    expect(markup).toContain('href="/projects/regional-bridge"');
    expect(markup).toContain("object-cover");
    expect(markup).toContain("from-black/90");
    expect(markup).toContain("line-clamp-3");
    expect(markup).toContain("group-hover:scale-105");
    expect(markup).not.toContain("<button");
  });

  it("does not link a project without a real slug", () => {
    const markup = renderToStaticMarkup(
      <ProjectCard project={{ ...project, slug: "" }} />,
    );

    expect(markup).not.toMatch(/<a[\s>]/);
    expect(markup).not.toContain("Read More");
  });

  it("keeps a safe image-less fallback without inventing a photo", () => {
    const markup = renderToStaticMarkup(
      <ProjectCard project={{ ...project, cover_image: null }} />,
    );

    expect(markup).not.toContain("<img");
    expect(markup).toContain("Regional bridge");
  });

  it("uses the API cover and alt text when present", () => {
    const markup = renderToStaticMarkup(<ProjectCard project={project} />);

    expect(markup).toContain('src="http://127.0.0.1:8000/media/project.jpg"');
    expect(markup).toContain('alt="Bridge at sunrise"');
  });

  it("uses project title as alt text when API alt is blank", () => {
    const markup = renderToStaticMarkup(
      <ProjectCard
        project={{
          ...project,
          cover_image: {
            image: "http://127.0.0.1:8000/media/project.jpg",
            alt_text: "   ",
            caption: "",
            is_cover: true,
            display_order: 1,
          },
        }}
      />,
    );

    expect(markup).toContain('alt="Regional bridge"');
  });

  it("maps every API project status label", () => {
    expect(PROJECT_STATUS_LABELS).toEqual({
      PLANNED: "Planned",
      ONGOING: "Ongoing",
      COMPLETED: "Completed",
      SUSPENDED: "Suspended",
    });
  });
});

describe("NewsCard", () => {
  it("renders a detail link with type, date, reading time, title, and Read More", () => {
    const markup = renderToStaticMarkup(<NewsCard article={article} layout="horizontal" />);

    expect(markup).toContain("Community event");
    expect(markup).toContain("Event");
    expect(markup).toMatch(/datetime="2026-11-05T09:00:00Z"/i);
    expect(markup).toContain("5 November 2026");
    expect(markup).toContain("1 min read");
    expect(markup).toContain('href="/news/community-event"');
    expect(markup).not.toContain("<button");
    expect(markup).toContain("Read More");
    expect(markup).toContain('class="text-line" aria-hidden="true">|</span>');
    expect(markup).not.toContain("\u2022");
    expect(markup).not.toContain("View All");
    // 50/50 desktop layout + framed/elevated image
    expect(markup).toContain("md:w-1/2");
    expect(markup).toContain("md:flex-row");
    expect(markup).toContain("rounded-xl");
    expect(markup).toContain("border-white");
  });

  it("links to the news index when slug is empty", () => {
    const markup = renderToStaticMarkup(
      <NewsCard article={{ ...article, slug: "" }} />,
    );

    expect(markup).toContain('href="/news"');
  });

  it("omits an invalid date instead of inventing one", () => {
    expect(formatPublishedDate("not-a-date")).toBeNull();

    const markup = renderToStaticMarkup(
      <NewsCard
        article={{ ...article, published_at: "not-a-date" }}
      />,
    );

    expect(markup).not.toContain("<time");
  });

  it("formats dates deterministically in UTC", () => {
    expect(formatPublishedDate("2026-01-01T00:30:00Z")).toBe("1 January 2026");
    expect(formatPublishedDate("2026-01-01T23:30:00Z")).toBe("1 January 2026");
  });

  it("maps the API content types", () => {
    expect(NEWS_CONTENT_TYPE_LABELS).toEqual({
      NEWS: "News",
      EVENT: "Event",
    });
  });
});

describe("ValueCard", () => {
  it("renders title and description without interpreting the icon field", () => {
    const markup = renderToStaticMarkup(<ValueCard value={value} />);

    expect(markup).toContain("Integrity");
    expect(markup).toContain("A real value description.");
    expect(markup).not.toContain("rocket-launch");
  });

  it("omits an empty description", () => {
    const markup = renderToStaticMarkup(
      <ValueCard value={{ ...value, description: "   " }} />,
    );

    expect(markup).not.toContain("<p");
  });

  it("applies the animated gold border, lift, and gold shadow on hover", () => {
    const markup = renderToStaticMarkup(<ValueCard value={value} />);

    // Core value card: lift up on hover, soft shadow, Midroc gold border highlight.
    expect(markup).toContain("motion-safe:hover:-translate-y-1");
    expect(markup).toContain("hover:border-brand-gold/60");
    expect(markup).toContain("hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)]");
    expect(markup).toContain("shadow-[0_2px_10px_rgba(15,23,42,0.03)]");
    expect(markup).toContain("focus-visible:border-brand-gold");
    expect(markup).toContain("motion-reduce:transition-none");
  });
});
