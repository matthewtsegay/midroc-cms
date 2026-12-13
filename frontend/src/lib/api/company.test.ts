import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAwards, getSisterCompanies, getSisterCompany } from "./company";
import { ApiQueryError } from "./query";
import type {
  Award,
  PaginatedResponse,
  SisterCompanyDetail,
  SisterCompanyList,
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

const award: Award = {
  title: "Excellence award",
  issuing_organization: "Industry body",
  description: "A verified award description.",
  award_date: "2025-05-10",
  image: "https://cdn.example.test/award.jpg",
  display_order: 1,
};

const sisterCompany: SisterCompanyList = {
  name: "Midroc subsidiary",
  slug: "midroc-subsidiary",
  description: "A verified company description.",
  logo: null,
  website_url: "https://example.test",
  display_order: 1,
};

const sisterCompanyDetail: SisterCompanyDetail = {
  ...sisterCompany,
  banner_image: null,
  seo_title: "",
  seo_description: "",
  sections: [
    {
      heading: "Company overview",
      body: "Verified section copy.",
      image: null,
      image_alt: "",
      layout_type: "TEXT_ONLY",
      display_order: 1,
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

describe("company API readers", () => {
  beforeEach(() => {
    process.env.DJANGO_API_BASE_URL = API_BASE_URL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.DJANGO_API_BASE_URL;
  });

  it("reads published awards and forwards only verified filters", async () => {
    const response = paginated([award]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getAwards({ year: "2025", page: "2", arbitrary: "discard" }),
    ).resolves.toEqual(response);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/awards/?year=2025&page=2`,
    );
  });

  it("reads sister companies from the list endpoint", async () => {
    const response = paginated([sisterCompany]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSisterCompanies()).resolves.toEqual(response);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/sister-companies/`,
    );
  });

  it("encodes the sister company slug and returns nested sections", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(sisterCompanyDetail));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSisterCompany("midroc/sub")).resolves.toEqual(
      sisterCompanyDetail,
    );

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/v1/sister-companies/midroc%2Fsub/`,
    );
  });

  it.each([
    ["malformed year", "20x5"],
    ["year zero", "0000"],
  ])("rejects a %s before making a request", async (_label, year) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAwards({ year })).rejects.toBeInstanceOf(ApiQueryError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
