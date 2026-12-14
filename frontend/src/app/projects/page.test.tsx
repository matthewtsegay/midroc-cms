import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <span data-image-src={src} data-image-alt={alt} />,
}));

// Mock the API to return curated projects for testing
const curatedProjects = [
  {
    slug: "sheraton-addis-hotel-project",
    title: "Sheraton Addis Hotel Project",
    summary: "Luxury hotel project in Addis Ababa",
    category: { name: "Building" },
    status: "COMPLETED",
    is_featured: true,
    cover_image: { image: "/images/sheraton.jpg", alt_text: "Sheraton Addis Hotel" },
    location: "Addis Ababa",
    client: "Sheraton",
    start_date: "2010-01-01",
    end_date: "2012-12-31",
    published_at: "2012-12-31",
    content: "Sheraton Addis Hotel Project content",
  },
  {
    slug: "african-union-conference-center",
    title: "African Union Conference Center and Office Complex Project (AU)",
    summary: "AU headquarters project",
    category: { name: "Building" },
    status: "COMPLETED",
    is_featured: true,
    cover_image: { image: "/images/au.jpg", alt_text: "African Union Conference Center" },
    location: "Addis Ababa",
    client: "African Union",
    start_date: "2010-01-01",
    end_date: "2012-12-31",
    published_at: "2012-12-31",
    content: "AU Conference Center content",
  },
  {
    slug: "asaita-stadium-project",
    title: "Asaita Stadium Project",
    summary: "Stadium project in Asaita",
    category: { name: "Building" },
    status: "ONGOING",
    is_featured: false,
    cover_image: { image: "/images/asaita.jpg", alt_text: "Asaita Stadium" },
    location: "Asaita",
    client: "Government",
    start_date: "2020-01-01",
    end_date: null,
    published_at: "2023-01-01",
    content: "Asaita Stadium content",
  },
  {
    slug: "azezo-metema-road-project",
    title: "Azezo Metema Road Project",
    summary: "Road construction project",
    category: { name: "Road" },
    status: "COMPLETED",
    is_featured: false,
    cover_image: { image: "/images/azezo.jpg", alt_text: "Azezo Metema Road" },
    location: "Azezo",
    client: "ERA",
    start_date: "2015-01-01",
    end_date: "2018-12-31",
    published_at: "2018-12-31",
    content: "Azezo Metema Road content",
  },
  {
    slug: "arbaminch-jinka-road-project",
    title: "Arbaminch - Jinka Road Project",
    summary: "Road construction project",
    category: { name: "Road" },
    status: "ONGOING",
    is_featured: false,
    cover_image: { image: "/images/arbaminch.jpg", alt_text: "Arbaminch Jinka Road" },
    location: "Arbaminch",
    client: "ERA",
    start_date: "2019-01-01",
    end_date: null,
    published_at: "2023-01-01",
    content: "Arbaminch Jinka Road content",
  },
];

vi.mock("@/lib/api/projects", () => ({
  getProjects: vi.fn(async (params: Record<string, string> = {}) => {
    let results = [...curatedProjects];
    if (params.status) {
      const status = params.status.toUpperCase();
      results = results.filter((p) => p.status === status);
    }
    if (params.category) {
      const category = params.category.toLowerCase();
      results = results.filter((p) => p.category.name.toLowerCase().includes(category));
    }
    return {
      results,
      count: results.length,
      next: null,
      previous: null,
    };
  }),
  getProjectCategories: vi.fn(async () => ({
    results: [
      { slug: "road", name: "Road" },
      { slug: "building", name: "Building" },
      { slug: "infrastructure", name: "Infrastructure" },
    ],
    count: 3,
    next: null,
    previous: null,
  })),
}));

// Mock ProjectsList to render actual project data instead of skeleton
vi.mock("@/components/shared/ProjectsList", () => ({
  ProjectsList: ({ projects, initialFilter }: { projects: { results: typeof curatedProjects; count: number }; initialFilter: string }) => {
    const TABS = ["All", "Ongoing", "Completed", "Road", "Building", "Infrastructure"] as const;
    type Tab = (typeof TABS)[number];
    
    function tabFrom(v?: string | string[]): Tab {
      const value = Array.isArray(v) ? v[0] : v;
      const t = TABS.find((x) => x.toLowerCase() === (value || "").toLowerCase());
      return t || "All";
    }
    
    function matches(project: typeof curatedProjects[0], tab: Tab) {
      const cat = (project.category.name || "").toLowerCase();
      if (tab === "All") return true;
      if (tab === "Ongoing") return project.status === "ONGOING";
      if (tab === "Completed") return project.status === "COMPLETED";
      if (tab === "Road") return cat.includes("road");
      if (tab === "Building") return cat.includes("building");
      if (tab === "Infrastructure") return cat.includes("infrastructure");
      return true;
    }
    
    const active = tabFrom(initialFilter);
    const filtered = projects.results.filter((p) => matches(p, active));
    
    return (
      <div>
        {filtered.map((project) => (
          <div key={project.slug} data-testid="project-card">
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <a href={`/projects/${project.slug}`}>Read More</a>
          </div>
        ))}
      </div>
    );
  },
}));

// Mock ProjectsLoadingSkeleton to render nothing
vi.mock("@/components/shared/ProjectsLoadingSkeleton", () => ({
  ProjectsLoadingSkeleton: () => null,
  ProjectsHeaderSkeleton: () => null,
}));

import { ProjectsPageContent } from "./page";

async function renderPage(params: Record<string, string | string[] | undefined> = {}) {
  const element = await ProjectsPageContent({ searchParams: Promise.resolve(params) });
  return renderToStaticMarkup(element);
}

describe("projects listing route", () => {
  it("renders curated portfolio with only the 6 sub-nav tabs and Read More links", async () => {
    const markup = await renderPage();
    expect(markup).toContain("Project portfolio");
    expect(markup).toContain("Built for lasting impact");
    for (const tab of ["All", "Ongoing", "Completed", "Road", "Building", "Infrastructure"]) {
      expect(markup).toContain(`>${tab}<`);
    }
    expect(markup).not.toContain("Planned");
    expect(markup).not.toContain("Suspended");
    expect(markup).not.toContain("Apply dates");
    expect(markup).toContain("Read More");
    expect(markup).toContain('href="/projects/sheraton-addis-hotel-project"');
  });

  it("includes flagship and active project names from backend results", async () => {
    const markup = await renderPage();
    const names = [
      "Sheraton Addis Hotel Project",
      "African Union Conference Center and Office Complex Project (AU)",
      "Asaita Stadium Project",
      "Azezo Metema Road Project",
      "Arbaminch - Jinka Road Project",
    ];
    for (const name of names) expect(markup).toContain(name);
  });

  it("filters by the supported tabs", async () => {
    const ongoing = await renderPage({ filter: "ongoing" });
    expect(ongoing).toContain("Asaita Stadium Project");
    expect(ongoing).not.toContain("Sheraton Addis Hotel Project");

    const road = await renderPage({ filter: "road" });
    expect(road).toContain("Azezo Metema Road Project");
    expect(road).toContain("Arbaminch - Jinka Road Project");
    expect(road).not.toContain("Sheraton Addis Hotel Project");
  });
});
