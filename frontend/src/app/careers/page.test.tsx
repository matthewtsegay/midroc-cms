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
  summary: "Deliver civil works across regional infrastructure projects.",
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
    expect(markup).toContain("Deliver civil works across regional infrastructure projects.");
    expect(markup).toContain("31 December 2026");
    expect(markup).toContain('href="/careers/civil-engineer"');
    expect(markup).toContain(">Apply<");
    expect(markup).toContain("Join our team");
    expect(mocks.getCareers).toHaveBeenCalledWith({});
  });

  it("renders an honest empty state", async () => {
    const markup = await renderListing({ results: [] });

    expect(markup).toContain("No open positions right now");
    expect(markup).not.toContain("Civil Engineer");
  });

  it("uses only approved query params for the careers fetch", async () => {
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
      response: paginated([job], { count: 1 }),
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
    expect(markup).toContain("Civil Engineer");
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
