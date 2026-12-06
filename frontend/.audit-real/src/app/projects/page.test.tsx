import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  PaginatedResponse,
  ProjectCategory,
  ProjectList,
} from "@/lib/api/types";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getProjectCategories: vi.fn(),
  getProjects: vi.fn(),
}));

vi.mock("@/lib/api/projects", () => ({
  getProjectCategories: mocks.getProjectCategories,
  getProjects: mocks.getProjects,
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

import ProjectsPage from "./page";

const categories: ProjectCategory[] = [
  {
    name: "Infrastructure",
    slug: "infrastructure",
    description: "",
    display_order: 1,
  },
  {
    name: "Energy",
    slug: "energy",
    description: "",
    display_order: 2,
  },
];

const project = (overrides: Partial<ProjectList> = {}): ProjectList => ({
  title: "Highway project",
  slug: "highway-project",
  summary: "A verified project summary.",
  category: { name: "Infrastructure", slug: "infrastructure" },
  status: "ONGOING",
  location: "Addis Ababa",
  client: "",
  start_date: null,
  end_date: null,
  progress_percent: null,
  is_featured: false,
  published_at: null,
  cover_image: null,
  ...overrides,
});

const paginated = (
  results: ProjectList[],
  overrides: Partial<PaginatedResponse<ProjectList>> = {},
): PaginatedResponse<ProjectList> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

function extractHref(markup: string, label: string) {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = markup.match(
    new RegExp(`<a href="([^"]*)"[^>]*>${escapedLabel}</a>`),
  );
  return match?.[1].replace(/&amp;/g, "&");
}

async function renderListing({
  params = {},
  results = [project()],
  response,
  categoryResults = categories,
}: {
  params?: Record<string, string | string[] | undefined>;
  results?: ProjectList[];
  response?: PaginatedResponse<ProjectList>;
  categoryResults?: ProjectCategory[];
} = {}) {
  mocks.getProjects.mockResolvedValue(response ?? paginated(results));
  mocks.getProjectCategories.mockResolvedValue({
    count: categoryResults.length,
    next: null,
    previous: null,
    results: categoryResults,
  });

  const element = await ProjectsPage({
    searchParams: Promise.resolve(params),
  });
  return renderToStaticMarkup(element);
}

describe("projects listing route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders real projects and categories with detail links", async () => {
    const markup = await renderListing();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Projects");
    expect(markup).toContain("Highway project");
    expect(markup).toContain("A verified project summary.");
    expect(markup).toContain("Infrastructure");
    expect(markup).toContain("Energy");
    expect(markup).toContain('href="/projects/highway-project"');
    expect(mocks.getProjects).toHaveBeenCalledWith({});
    expect(mocks.getProjectCategories).toHaveBeenCalledWith({
      page_size: "50",
    });
  });

  it("shows a clear empty state and omits the project grid", async () => {
    const markup = await renderListing({ results: [] });

    expect(markup).toContain("No projects match these filters.");
    expect(markup).not.toContain("<ul role=\"list\" class=\"mt-8");
  });

  it("uses only approved query keys and preserves filters in category and status links", async () => {
    const markup = await renderListing({
      params: {
        category: "infrastructure",
        status: "ONGOING",
        featured: "false",
        published_from: "2026-01-01",
        published_to: "2026-06-30",
        ordering: "title",
        page: "3",
        page_size: "24",
        tracking: "discard-me",
      },
      response: paginated([project()], {
        count: 100,
        next: "https://untrusted.example.test/projects/?page=99",
        previous: "https://untrusted.example.test/projects/?page=1",
      }),
    });

    expect(mocks.getProjects).toHaveBeenCalledWith({
      category: "infrastructure",
      status: "ONGOING",
      featured: "false",
      published_from: "2026-01-01",
      published_to: "2026-06-30",
      ordering: "title",
      page: "3",
      page_size: "24",
    });
    expect(extractHref(markup, "Energy")).toBe(
      "/projects?category=energy&status=ONGOING&featured=false&published_from=2026-01-01&published_to=2026-06-30&ordering=title&page_size=24&page=1",
    );
    expect(extractHref(markup, "Completed")).toBe(
      "/projects?category=infrastructure&status=COMPLETED&featured=false&published_from=2026-01-01&published_to=2026-06-30&ordering=title&page_size=24&page=1",
    );
    expect(extractHref(markup, "Featured only")).toBe(
      "/projects?category=infrastructure&status=ONGOING&featured=true&published_from=2026-01-01&published_to=2026-06-30&ordering=title&page_size=24&page=1",
    );
    expect(extractHref(markup, "Newest")).toBe(
      "/projects?category=infrastructure&status=ONGOING&featured=false&published_from=2026-01-01&published_to=2026-06-30&ordering=-published_at&page_size=24&page=1",
    );
    expect(extractHref(markup, "Previous")).toBe(
      "/projects?category=infrastructure&status=ONGOING&featured=false&published_from=2026-01-01&published_to=2026-06-30&ordering=title&page_size=24&page=2",
    );
    expect(extractHref(markup, "Next")).toBe(
      "/projects?category=infrastructure&status=ONGOING&featured=false&published_from=2026-01-01&published_to=2026-06-30&ordering=title&page_size=24&page=4",
    );
    expect(markup).toContain("Page 3 of 5");
    expect(markup).not.toContain("untrusted.example.test");
    expect(markup).not.toContain("discard-me");
  });

  it("applies only the verified project date filters", async () => {
    const markup = await renderListing({
      params: {
        published_from: "2026-01-01",
        published_to: "",
        ignored: "discard-me",
      },
    });

    expect(mocks.getProjects).toHaveBeenCalledWith({
      published_from: "2026-01-01",
    });
    expect(markup).toContain('name="published_from"');
    expect(markup).toContain('value="2026-01-01"');
    expect(markup).toContain('name="published_to"');
    expect(markup).not.toContain("discard-me");
  });

  it("renders a safe filter error without exposing validation details", async () => {
    mocks.getProjects.mockRejectedValue(
      new ApiQueryError("status", "must be a supported status"),
    );

    const markup = renderToStaticMarkup(
      await ProjectsPage({
        searchParams: Promise.resolve({ status: "UNKNOWN" }),
      }),
    );

    expect(markup).toContain("One or more project filters are invalid.");
    expect(markup).toContain('href="/projects"');
    expect(markup).not.toContain("must be a supported status");
    expect(mocks.getProjectCategories).not.toHaveBeenCalled();
  });

  it("does not link a project when its backend slug is blank", async () => {
    const markup = await renderListing({
      results: [project({ slug: "" })],
    });

    expect(markup).toContain("Highway project");
    expect(markup).not.toContain('href="/projects/"');
  });
});
