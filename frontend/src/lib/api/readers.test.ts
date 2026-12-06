import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getOfficeLocations, getPrimaryOfficeLocation } from "./contact";
import { ApiError } from "./errors";
import { getHomePage } from "./home";
import { getMainNavigation } from "./navigation";
import { PUBLIC_API_REVALIDATE_SECONDS } from "./client";
import type {
  HomeResponse,
  NavigationMenu,
  OfficeLocation,
  PaginatedResponse,
} from "./types";

const API_BASE_URL = "http://127.0.0.1:8000/api";

const homeFixture: HomeResponse = {
  site_profile: {
    company_name: "Midroc",
    tagline: "Building lasting value",
    short_description: "A diversified group.",
    logo: null,
    favicon: null,
    copyright_text: "© Midroc",
    updated_at: "2026-01-01T00:00:00Z",
  },
  hero_slides: [
    {
      id: 1,
      heading: "Real heading",
      subheading: "Real subheading",
      image: "http://127.0.0.1:8000/media/hero.jpg",
      image_alt: "Hero image",
      button_label: "",
      button_url: "",
    },
  ],
  about_teaser: null,
  featured_projects: [],
  core_values: [],
  latest_news: [],
};

const navigationFixture: NavigationMenu = {
  code: "main",
  name: "Main",
  items: [
    {
      title: "Projects",
      link_type: "INTERNAL",
      href: "/projects",
      open_new_tab: false,
      display_order: 1,
      children: [],
    },
  ],
};

const officesFixture: PaginatedResponse<OfficeLocation> = {
  count: 2,
  next: "http://127.0.0.1:8000/api/v1/contact/locations/?page=2",
  previous: null,
  results: [
    {
      name: "Branch Office",
      address: "Branch Road",
      city: "Adama",
      country: "Ethiopia",
      map_embed_url: "",
      latitude: null,
      longitude: null,
      is_primary: false,
      channels: [],
    },
    {
      name: "Head Office",
      address: "Bole Road",
      city: "Addis Ababa",
      country: "Ethiopia",
      map_embed_url: "",
      latitude: null,
      longitude: null,
      is_primary: true,
      channels: [],
    },
  ],
};

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Server Error",
    json: async () => data,
  };
}

describe("API domain readers", () => {
  beforeEach(() => {
    process.env.DJANGO_API_BASE_URL = API_BASE_URL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.DJANGO_API_BASE_URL;
  });

  it("getHomePage requests /v1/home/ and preserves the serializer shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(homeFixture));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getHomePage()).resolves.toEqual(homeFixture);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/v1/home/`);
    expect(fetchMock.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        method: "GET",
        cache: "force-cache",
        next: { revalidate: PUBLIC_API_REVALIDATE_SECONDS },
      }),
    );
  });

  it("getMainNavigation requests /v1/navigation/main/", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(navigationFixture));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getMainNavigation()).resolves.toEqual(navigationFixture);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/navigation/main/`,
    );
  });

  it("getOfficeLocations preserves the pagination envelope", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(officesFixture));
    vi.stubGlobal("fetch", fetchMock);

    const response = await getOfficeLocations();

    expect(response).toEqual(officesFixture);
    expect(response.count).toBe(2);
    expect(response.next).toBe(officesFixture.next);
    expect(response.previous).toBeNull();
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/contact/locations/`,
    );
  });

  it("getPrimaryOfficeLocation prefers the explicit primary office", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(officesFixture)),
    );

    const office = await getPrimaryOfficeLocation();

    expect(office?.name).toBe("Head Office");
    expect(office?.is_primary).toBe(true);
  });

  it("getPrimaryOfficeLocation falls back to the first result", async () => {
    const response: PaginatedResponse<OfficeLocation> = {
      ...officesFixture,
      results: officesFixture.results.map((office) => ({
        ...office,
        is_primary: false,
      })),
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(response)));

    const office = await getPrimaryOfficeLocation();

    expect(office?.name).toBe("Branch Office");
  });

  it("getPrimaryOfficeLocation returns null for an empty page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ count: 0, next: null, previous: null, results: [] }),
      ),
    );

    await expect(getPrimaryOfficeLocation()).resolves.toBeNull();
  });

  it("surfaces failures as safe ApiError categories", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 500)));

    await expect(getHomePage()).rejects.toMatchObject({
      name: "ApiError",
      category: "http",
      status: 500,
    });
    await expect(getHomePage()).rejects.toBeInstanceOf(ApiError);
  });
});

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = path.join(directory, entry);
    return statSync(fullPath).isDirectory()
      ? listSourceFiles(fullPath)
      : [fullPath];
  });
}

describe("API reader boundaries", () => {
  const srcRoot = path.join(process.cwd(), "src");
  const readerFileCacheCounts: Record<string, number> = {
    "home.ts": 1,
    "navigation.ts": 1,
    "contact.ts": 1,
    "pages.ts": 1,
    "projects.ts": 3,
    "news.ts": 2,
    "careers.ts": 2,
  };

  it("reader modules define request-scoped cache wrappers", () => {
    for (const [file, expectedCount] of Object.entries(readerFileCacheCounts)) {
      const source = readFileSync(
        path.join(srcRoot, "lib", "api", file),
        "utf8",
      );

      expect(source.match(/= cache\(/g)?.length ?? 0).toBe(expectedCount);
      expect(source).toContain('from "react"');
    }
  });

  it("no component creates a memoized reader", () => {
    const files = listSourceFiles(path.join(srcRoot, "components"));

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/\bcache\s*\(/);
    }
  });

  it("no source module requests the standalone site-profile endpoint", () => {
    const files = listSourceFiles(srcRoot).filter(
      (file) =>
        /\.(ts|tsx)$/.test(file) &&
        !file.endsWith(".test.ts") &&
        !file.endsWith(".test.tsx"),
    );

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toContain("/v1/site-profile/");
    }
  });
});
