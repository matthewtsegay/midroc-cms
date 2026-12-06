import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProjectDetail, ProjectImage } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getProject: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/projects", () => ({
  getProject: mocks.getProject,
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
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

import ProjectPage, { generateMetadata } from "./page";

const cover: ProjectImage = {
  image: "https://api.example.test/media/projects/cover.jpg",
  alt_text: "Road construction site from above",
  caption: "Main project photograph.",
  is_cover: true,
  display_order: 1,
};

const additionalImage: ProjectImage = {
  image: "https://api.example.test/media/projects/bridge.jpg",
  alt_text: "Bridge under construction",
  caption: "Bridge work in progress.",
  is_cover: false,
  display_order: 2,
};

const project: ProjectDetail = {
  title: "Highway project",
  slug: "highway-project",
  summary: "A verified project summary.",
  category: { name: "Infrastructure", slug: "infrastructure" },
  status: "ONGOING",
  location: "Addis Ababa",
  client: "Transport Authority",
  start_date: "2025-01-03",
  end_date: null,
  progress_percent: "42.50",
  is_featured: true,
  published_at: "2025-02-01T10:00:00Z",
  cover_image: cover,
  description: "The backend project description.",
  images: [cover, additionalImage],
};

function pageProps(slug = "highway-project") {
  return { params: Promise.resolve({ slug }) };
}

async function renderPage(value: ProjectDetail = project) {
  mocks.getProject.mockResolvedValue(value);
  const element = await ProjectPage(pageProps(value.slug));
  return renderToStaticMarkup(element);
}

describe("project detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders verified project fields and ordered project images", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Highway project");
    expect(markup).toContain("Infrastructure");
    expect(markup).toContain("A verified project summary.");
    expect(markup).toContain("The backend project description.");
    expect(markup).toContain("Transport Authority");
    expect(markup).toContain("Addis Ababa");
    expect(markup).toContain("42.50%");
    expect(markup).toContain("Main project photograph.");
    expect(markup).toContain("Bridge work in progress.");
    expect(markup).toContain(
      'data-image-alt="Road construction site from above"',
    );
    expect(markup).toContain('data-image-src="https://api.example.test/media/projects/bridge.jpg"');
    expect(markup.indexOf("cover.jpg")).toBeLessThan(
      markup.indexOf("bridge.jpg"),
    );
    expect(mocks.getProject).toHaveBeenCalledWith("highway-project");
  });

  it("omits nullable and blank optional fields", async () => {
    const markup = await renderPage({
      ...project,
      summary: "",
      category: { name: "", slug: "" },
      location: "",
      client: "",
      start_date: null,
      end_date: null,
      progress_percent: null,
      published_at: null,
      cover_image: null,
      description: "",
      images: [],
    });

    expect(markup).toContain("Highway project");
    expect(markup).not.toContain("A verified project summary.");
    expect(markup).not.toContain("Transport Authority");
    expect(markup).not.toContain("Start date");
    expect(markup).not.toContain("End date");
    expect(markup).not.toContain("Progress");
    expect(markup).not.toContain("Project images");
    expect(markup).not.toContain("Published");
  });

  it("uses the visible title and summary for metadata", async () => {
    mocks.getProject.mockResolvedValue(project);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Highway project",
      description: "A verified project summary.",
    });
  });

  it("omits metadata description when the backend summary is blank", async () => {
    mocks.getProject.mockResolvedValue({ ...project, summary: "" });

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Highway project",
    });
  });

  it("maps a genuine backend 404 to notFound", async () => {
    mocks.getProject.mockRejectedValue(new ApiError("http", 404));

    await expect(ProjectPage(pageProps())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["server error", new ApiError("http", 500)],
    ["timeout", new ApiError("timeout")],
    ["network failure", new ApiError("network")],
    ["invalid response", new ApiError("invalid_response")],
  ])("does not turn a %s into notFound", async (_label, error) => {
    mocks.getProject.mockRejectedValue(error);

    await expect(ProjectPage(pageProps())).rejects.toBe(error);
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("maps a reader-rejected invalid slug to notFound", async () => {
    mocks.getProject.mockRejectedValue(
      new ApiQueryError("slug", "must not be blank"),
    );

    await expect(ProjectPage(pageProps(" "))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});
