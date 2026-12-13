import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAllOfficeLocations } from "./contact";
import { getCareer, getCareers } from "./careers";
import { getNews, getNewsArticle } from "./news";
import { getContentPage } from "./pages";
import { getProject, getProjectCategories, getProjects } from "./projects";
import { ApiError } from "./errors";
import { ApiQueryError } from "./query";
import type {
  ContentPageDetail,
  JobOpeningDetail,
  NewsArticleDetail,
  OfficeLocation,
  PaginatedResponse,
  ProjectDetail,
} from "./types";

const API_BASE_URL = "http://127.0.0.1:8000/api";

const paginated = <T>(
  results: T[],
  count = results.length,
  next: string | null = null,
): PaginatedResponse<T> => ({
  count,
  next,
  previous: null,
  results,
});

const pageFixture: ContentPageDetail = {
  title: "About",
  slug: "about",
  introduction: "About the company.",
  banner_image: null,
  seo_title: "",
  seo_description: "",
  published_at: "2026-01-01T00:00:00Z",
  sections: [],
};

const projectFixture: ProjectDetail = {
  title: "Road project",
  slug: "road-project",
  summary: "Project summary.",
  category: { name: "Infrastructure", slug: "infrastructure" },
  status: "ONGOING",
  location: "Addis Ababa",
  client: "",
  start_date: null,
  end_date: null,
  progress_percent: null,
  is_featured: false,
  published_at: "2026-01-01T00:00:00Z",
  cover_image: null,
  description: "Project details.",
  images: [],
};

const newsFixture: NewsArticleDetail = {
  title: "Annual event",
  slug: "annual-event",
  content_type: "NEWS",
  summary: "Event summary.",
  published_at: "2026-02-01T00:00:00Z",
  body: "Article body.",
  media: [
    {
      media_type: "IMAGE",
      file: "https://cdn.example.test/news.jpg",
      external_url: "",
      caption: "Approved caption field, not alt text.",
      display_order: 1,
    },
    {
      media_type: "VIDEO",
      file: null,
      external_url: "https://video.example.test/watch",
      caption: "Video caption.",
      display_order: 2,
    },
  ],
};

const careerFixture: JobOpeningDetail = {
  title: "Engineer",
  slug: "engineer",
  department: "Engineering",
  employment_type: "FULL_TIME",
  location: "Addis Ababa",
  summary: "Role summary.",
  closing_date: null,
  published_at: null,
  description: "Role description.",
  requirements: "Role requirements.",
};

const office = (name: string): OfficeLocation => ({
  name,
  address: "Office Road",
  city: "Addis Ababa",
  country: "Ethiopia",
  map_embed_url: "",
  latitude: null,
  longitude: null,
  is_primary: false,
  channels: [],
});

const invalidInputs: Array<{
  label: string;
  parameter: string;
  request: () => Promise<unknown>;
}> = [
  {
    label: "invalid boolean",
    parameter: "featured",
    request: () => getProjects({ featured: "yes" }),
  },
  {
    label: "unsupported project status",
    parameter: "status",
    request: () => getProjects({ status: "ARCHIVED" }),
  },
  {
    label: "empty project status",
    parameter: "status",
    request: () => getProjects({ status: "" }),
  },
  {
    label: "unsupported project ordering",
    parameter: "ordering",
    request: () => getProjects({ ordering: "-created_at" }),
  },
  {
    label: "empty project category",
    parameter: "category",
    request: () => getProjects({ category: "  " }),
  },
  {
    label: "unsupported news content type",
    parameter: "content_type",
    request: () => getNews({ content_type: "PRESS" }),
  },
  {
    label: "empty news content type",
    parameter: "content_type",
    request: () => getNews({ content_type: "" }),
  },
  {
    label: "unsupported news ordering",
    parameter: "ordering",
    request: () => getNews({ ordering: "display_order" }),
  },
  {
    label: "malformed published date",
    parameter: "published_from",
    request: () => getNews({ published_from: "2026/01/01" }),
  },
  {
    label: "impossible calendar date",
    parameter: "published_to",
    request: () => getNews({ published_to: "2026-02-30" }),
  },
  {
    label: "malformed year",
    parameter: "year",
    request: () => getNews({ year: "20x6" }),
  },
  {
    label: "year zero",
    parameter: "year",
    request: () => getNews({ year: "0000" }),
  },
  {
    label: "unsupported employment type",
    parameter: "employment_type",
    request: () => getCareers({ employment_type: "EXECUTIVE" }),
  },
  {
    label: "unsupported career ordering",
    parameter: "ordering",
    request: () => getCareers({ ordering: "department" }),
  },
  {
    label: "empty department",
    parameter: "department",
    request: () => getCareers({ department: " " }),
  },
  {
    label: "empty location",
    parameter: "location",
    request: () => getCareers({ location: "" }),
  },
  {
    label: "malformed career date",
    parameter: "closing_before",
    request: () => getCareers({ closing_before: "tomorrow" }),
  },
  {
    label: "zero page number",
    parameter: "page",
    request: () => getProjects({ page: "0" }),
  },
  {
    label: "negative page number",
    parameter: "page",
    request: () => getNews({ page: "-1" }),
  },
  {
    label: "fractional page number",
    parameter: "page",
    request: () => getCareers({ page: "1.5" }),
  },
  {
    label: "unsafe page number",
    parameter: "page",
    request: () => getProjects({ page: "9007199254740992" }),
  },
  {
    label: "blank page number",
    parameter: "page",
    request: () => getNews({ page: "" }),
  },
  {
    label: "zero page size",
    parameter: "page_size",
    request: () => getProjects({ page_size: "0" }),
  },
  {
    label: "page size above the backend maximum",
    parameter: "page_size",
    request: () => getNews({ page_size: "51" }),
  },
  {
    label: "negative page size",
    parameter: "page_size",
    request: () => getCareers({ page_size: "-2" }),
  },
  {
    label: "fractional page size",
    parameter: "page_size",
    request: () => getProjects({ page_size: "1.5" }),
  },
  {
    label: "blank page size",
    parameter: "page_size",
    request: () => getNews({ page_size: "" }),
  },
  {
    label: "repeated pagination values",
    parameter: "page",
    request: () => getProjects({ page: ["1", "2"] }),
  },
];

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Server Error",
    json: async () => data,
  };
}

describe("Stage 5.4 domain API readers", () => {
  beforeEach(() => {
    process.env.DJANGO_API_BASE_URL = API_BASE_URL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.DJANGO_API_BASE_URL;
  });

  it("uses fixed detail endpoints and safely encodes every slug segment", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(pageFixture))
      .mockResolvedValueOnce(jsonResponse(projectFixture))
      .mockResolvedValueOnce(jsonResponse(newsFixture))
      .mockResolvedValueOnce(jsonResponse(careerFixture));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getContentPage("about/overview")).resolves.toEqual(pageFixture);
    await expect(getProject("project%20one")).resolves.toEqual(projectFixture);
    await expect(getNewsArticle("annual-event")).resolves.toEqual(newsFixture);
    await expect(getCareer("engineering/role")).resolves.toEqual(careerFixture);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${API_BASE_URL}/v1/pages/about%2Foverview/`,
      `${API_BASE_URL}/v1/projects/project%2520one/`,
      `${API_BASE_URL}/v1/news/annual-event/`,
      `${API_BASE_URL}/v1/careers/engineering%2Frole/`,
    ]);
  });

  it("reads project categories and preserves the DRF list envelope", async () => {
    const response = paginated([{ name: "Infrastructure", slug: "infrastructure", description: "", display_order: 1 }]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getProjectCategories()).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/project-categories/`,
    );
  });

  it("serializes only the verified project filters", async () => {
    const response = paginated([]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getProjects({
        category: " infrastructure ",
        status: "ONGOING",
        featured: "1",
        published_from: "2026-01-01",
        published_to: "2026-12-31",
        ordering: "title",
        page: "2",
        page_size: "50",
        arbitrary: "must-not-pass",
      }),
    ).resolves.toEqual(response);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/projects/?category=infrastructure&status=ONGOING&featured=true&published_from=2026-01-01&published_to=2026-12-31&ordering=title&page=2&page_size=50`,
    );
  });

  it("serializes only the verified news filters and returns detail media fields", async () => {
    const listResponse = paginated([]);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(listResponse))
      .mockResolvedValueOnce(jsonResponse(newsFixture));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getNews({
        content_type: "EVENT",
        published_from: "2026-01-01",
        published_to: "2026-12-31",
        year: "2026",
        ordering: "-published_at",
        page: "3",
        page_size: "12",
        arbitrary: "must-not-pass",
      }),
    ).resolves.toEqual(listResponse);
    await expect(getNewsArticle("annual-event")).resolves.toEqual(newsFixture);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/news/?content_type=EVENT&published_from=2026-01-01&published_to=2026-12-31&year=2026&ordering=-published_at&page=3&page_size=12`,
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      `${API_BASE_URL}/v1/news/annual-event/`,
    );
    expect(newsFixture.media[0]).toEqual({
      media_type: "IMAGE",
      file: "https://cdn.example.test/news.jpg",
      external_url: "",
      caption: "Approved caption field, not alt text.",
      display_order: 1,
    });
    expect(newsFixture.media[1].file).toBeNull();
    expect(newsFixture.media[1].external_url).toBe(
      "https://video.example.test/watch",
    );
  });

  it("serializes only the verified career filters", async () => {
    const response = paginated([]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getCareers({
        department: "Engineering",
        employment_type: "FULL_TIME",
        location: "Addis",
        closing_before: "2026-12-31",
        closing_after: "2026-01-01",
        ordering: "closing_date",
        page: "1",
        page_size: "50",
        arbitrary: "must-not-pass",
      }),
    ).resolves.toEqual(response);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/careers/?department=Engineering&employment_type=FULL_TIME&location=Addis&closing_before=2026-12-31&closing_after=2026-01-01&ordering=closing_date&page=1&page_size=50`,
    );
  });

  it.each(invalidInputs)(
    "rejects $label before making a request",
    async ({ request, parameter }) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      await expect(request()).rejects.toMatchObject({
        name: "ApiQueryError",
        parameter,
      });

      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["empty slug", ""],
    ["whitespace-only slug", "   "],
    ["malformed Unicode slug", "\uD800"],
  ])("rejects %s before making a request", async (_label, slug) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getContentPage(slug)).rejects.toBeInstanceOf(ApiQueryError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("follows contact pagination using trusted page-number URLs only", async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) =>
      office(`Office ${index + 1}`),
    );
    const lastOffice = office("Office 51");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          paginated(
            firstPage,
            51,
            "https://untrusted.example.test/locations/?page=999",
          ),
        ),
      )
      .mockResolvedValueOnce(jsonResponse(paginated([lastOffice], 51)));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAllOfficeLocations()).resolves.toEqual([
      ...firstPage,
      lastOffice,
    ]);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${API_BASE_URL}/v1/contact/locations/?page=1&page_size=50`,
      `${API_BASE_URL}/v1/contact/locations/?page=2&page_size=50`,
    ]);
  });

  it("stops contact pagination when next is null", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(paginated([office("Only Office")], 1)),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAllOfficeLocations()).resolves.toEqual([
      office("Only Office"),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not return partial office data when a later page fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          paginated(
            Array.from({ length: 50 }, (_, index) =>
              office(`Office ${index + 1}`),
            ),
            51,
            "https://untrusted.example.test/locations/?page=2",
          ),
        ),
      )
      .mockResolvedValueOnce(jsonResponse({}, 503));
    vi.stubGlobal("fetch", fetchMock);

    const error = await getAllOfficeLocations().then(
      () => {
        throw new Error("Expected office pagination to fail");
      },
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      name: "ApiError",
      category: "http",
      status: 503,
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${API_BASE_URL}/v1/contact/locations/?page=1&page_size=50`,
      `${API_BASE_URL}/v1/contact/locations/?page=2&page_size=50`,
    ]);
  });

  it("fails on inconsistent office pagination instead of returning partial data", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        paginated(
          [office("Only Office")],
          1,
          "https://untrusted.example.test/locations/?page=2",
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAllOfficeLocations()).rejects.toMatchObject({
      name: "ApiError",
      category: "invalid_response",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

});
