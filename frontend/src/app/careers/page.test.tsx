import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  JobOpeningList,
  PaginatedResponse,
} from "@/lib/api/types";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getCareers: vi.fn(),
}));

vi.mock("@/lib/api/careers", () => ({
  getCareers: mocks.getCareers,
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

import CareersPage from "./page";

const job: JobOpeningList = {
  title: "Civil Engineer",
  slug: "civil-engineer",
  department: "Engineering",
  employment_type: "FULL_TIME",
  location: "Addis Ababa",
  closing_date: "2026-12-31",
  published_at: "2026-11-15T08:00:00Z",
};

const paginated = (
  results: JobOpeningList[],
  overrides: Partial<PaginatedResponse<JobOpeningList>> = {},
): PaginatedResponse<JobOpeningList> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

function extractHref(markup: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return markup
    .match(new RegExp(`<a href="([^"]*)"[^>]*>${escaped}</a>`))?.[1]
    ?.replace(/&amp;/g, "&");
}

async function renderListing({
  params = {},
  results = [job],
  response,
}: {
  params?: Record<string, string | string[] | undefined>;
  results?: JobOpeningList[];
  response?: PaginatedResponse<JobOpeningList>;
} = {}) {
  mocks.getCareers.mockResolvedValue(response ?? paginated(results));
  const element = await CareersPage({
    searchParams: Promise.resolve(params),
  });
  return renderToStaticMarkup(element);
}

describe("careers listing route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders real open job details and links to a real slug", async () => {
    const markup = await renderListing();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Careers");
    expect(markup).toContain("Civil Engineer");
    expect(markup).toContain("Engineering");
    expect(markup).toContain("Full-time");
    expect(markup).toContain("Addis Ababa");
    expect(markup).toContain("31 December 2026");
    expect(markup).toContain('href="/careers/civil-engineer"');
    expect(markup).not.toContain("Apply now");
    expect(mocks.getCareers).toHaveBeenCalledWith({});
  });

  it("renders an honest empty state", async () => {
    const markup = await renderListing({ results: [] });

    expect(markup).toContain("No open positions are available.");
    expect(markup).not.toContain("Civil Engineer");
  });

  it("uses only approved filters and preserves them in pagination", async () => {
    const markup = await renderListing({
      params: {
        department: "Engineering",
        employment_type: "FULL_TIME",
        location: "Addis",
        closing_before: "2026-12-31",
        closing_after: "2026-01-01",
        ordering: "-closing_date",
        page: "2",
        page_size: "24",
        debug: "discard-me",
      },
      response: paginated([job], {
        count: 100,
        next: "https://untrusted.example.test/careers/?page=99",
        previous: "https://untrusted.example.test/careers/?page=1",
      }),
    });

    expect(mocks.getCareers).toHaveBeenCalledWith({
      department: "Engineering",
      employment_type: "FULL_TIME",
      location: "Addis",
      closing_before: "2026-12-31",
      closing_after: "2026-01-01",
      ordering: "-closing_date",
      page: "2",
      page_size: "24",
    });
    expect(extractHref(markup, "Previous")).toBe(
      "/careers?department=Engineering&employment_type=FULL_TIME&location=Addis&closing_before=2026-12-31&closing_after=2026-01-01&ordering=-closing_date&page_size=24&page=1",
    );
    expect(extractHref(markup, "Next")).toBe(
      "/careers?department=Engineering&employment_type=FULL_TIME&location=Addis&closing_before=2026-12-31&closing_after=2026-01-01&ordering=-closing_date&page_size=24&page=3",
    );
    expect(markup).toContain("Page 2 of 5");
    expect(markup).not.toContain("untrusted.example.test");
    expect(markup).not.toContain("discard-me");
  });

  it("shows a safe validation state for invalid filter values", async () => {
    mocks.getCareers.mockRejectedValue(
      new ApiQueryError("employment_type", "unsupported value"),
    );
    const markup = renderToStaticMarkup(
      await CareersPage({
        searchParams: Promise.resolve({ employment_type: "NOT_A_TYPE" }),
      }),
    );

    expect(markup).toContain("One or more career filters are invalid.");
    expect(markup).toContain('href="/careers"');
    expect(markup).not.toContain("unsupported value");
  });

  it("does not construct detail links for a missing slug", async () => {
    const markup = await renderListing({
      results: [{ ...job, slug: "" }],
    });

    expect(markup).toContain("Civil Engineer");
    expect(markup).not.toContain('href="/careers/"');
  });
});
