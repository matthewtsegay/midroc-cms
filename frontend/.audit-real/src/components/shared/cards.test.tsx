/* eslint-disable @next/next/no-img-element */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type {
  CoreValue,
  NewsArticleList,
  ProjectList,
} from "@/lib/api/types";

import {
  NEWS_CONTENT_TYPE_LABELS,
  NewsCard,
  formatPublishedDate,
} from "./NewsCard";
import { PROJECT_STATUS_LABELS, ProjectCard } from "./ProjectCard";
import { ValueCard } from "./ValueCard";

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
  published_at: null,
  cover_image: null,
};

const article: NewsArticleList = {
  title: "Community event",
  slug: "community-event",
  content_type: "EVENT",
  summary: "A real article summary.",
  published_at: "2026-11-05T09:00:00Z",
};

const value: CoreValue = {
  title: "Integrity",
  slug: "integrity",
  description: "A real value description.",
  icon: "rocket-launch",
  display_order: 1,
};

describe("ProjectCard", () => {
  it("links real project content to its detail route without a fake action", () => {
    const markup = renderToStaticMarkup(<ProjectCard project={project} />);

    expect(markup).toContain("Regional bridge");
    expect(markup).toContain("Infrastructure");
    expect(markup).toContain("Ongoing");
    expect(markup).toContain("Addis Ababa");
    expect(markup).toContain("A real project summary.");
    expect(markup).toContain('href="/projects/regional-bridge"');
    expect(markup).not.toContain("<button");
    expect(markup).not.toContain("Read More");
    expect(markup).not.toContain("View All");
  });

  it("does not link a project without a real slug", () => {
    const markup = renderToStaticMarkup(
      <ProjectCard project={{ ...project, slug: "" }} />,
    );

    expect(markup).not.toContain("<a");
  });

  it("handles a null cover without inventing a photograph", () => {
    const markup = renderToStaticMarkup(<ProjectCard project={project} />);

    expect(markup).not.toContain("<img");
  });

  it("uses the API cover and alt text when present", () => {
    const markup = renderToStaticMarkup(
      <ProjectCard
        project={{
          ...project,
          cover_image: {
            image: "http://127.0.0.1:8000/media/project.jpg",
            alt_text: "Bridge at sunrise",
            caption: "",
            is_cover: true,
            display_order: 1,
          },
        }}
      />,
    );

    expect(markup).toContain('src="http://127.0.0.1:8000/media/project.jpg"');
    expect(markup).toContain('alt="Bridge at sunrise"');
  });

  it("does not invent alt text when the API alt is blank", () => {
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

    expect(markup).toContain('alt=""');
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
  it("renders a text-only detail link with type, date, and summary", () => {
    const markup = renderToStaticMarkup(<NewsCard article={article} />);

    expect(markup).toContain("Community event");
    expect(markup).toContain("Event");
    expect(markup).toMatch(/datetime="2026-11-05T09:00:00Z"/i);
    expect(markup).toContain("5 November 2026");
    expect(markup).toContain("A real article summary.");
    expect(markup).not.toContain("<img");
    expect(markup).toContain('href="/news/community-event"');
    expect(markup).not.toContain("<button");
    expect(markup).not.toContain("Read More");
    expect(markup).not.toContain("View All");
  });

  it("does not link a news card without a backend slug", () => {
    const markup = renderToStaticMarkup(
      <NewsCard article={{ ...article, slug: "" }} />,
    );

    expect(markup).not.toContain("<a");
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
});
