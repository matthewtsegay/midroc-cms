import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { JobOpeningDetail } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { ApiQueryError } from "@/lib/api/query";

const mocks = vi.hoisted(() => ({
  getCareer: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/api/careers", () => ({
  getCareer: mocks.getCareer,
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

import CareerPage, { generateMetadata } from "./page";

const career: JobOpeningDetail = {
  title: "Civil Engineer",
  slug: "civil-engineer",
  department: "Engineering",
  employment_type: "FULL_TIME",
  location: "Addis Ababa",
  summary: "Verified role summary.",
  closing_date: "2026-12-31",
  published_at: null,
  description: "Verified role description.",
  requirements: "Verified role requirements.",
};

function pageProps(slug = "civil-engineer") {
  return { params: Promise.resolve({ slug }) };
}

async function renderPage(value: JobOpeningDetail = career) {
  mocks.getCareer.mockResolvedValue(value);
  return renderToStaticMarkup(await CareerPage(pageProps(value.slug)));
}

describe("career detail route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders verified job fields, requirements and the vacancy application form", async () => {
    const markup = await renderPage();

    expect(markup).toContain("<h1");
    expect(markup).toContain("Civil Engineer");
    expect(markup).toContain("Engineering");
    expect(markup).toContain("Full-time");
    expect(markup).toContain("Addis Ababa");
    expect(markup).toContain("31 December 2026");
    expect(markup).toContain("Verified role description.");
    expect(markup).toContain("Verified role requirements.");
    expect(markup).toContain("<form");
    expect(markup).toContain("Apply for this Role");
    expect(markup).toContain('name="job_opening_slug"');
    expect(markup).toContain('value="civil-engineer"');
    expect(mocks.getCareer).toHaveBeenCalledWith("civil-engineer");
  });

  it("omits blank optional fields and nullable dates", async () => {
    const markup = await renderPage({
      ...career,
      department: "",
      employment_type: "",
      location: "",
      closing_date: null,
      published_at: null,
      description: "",
      requirements: "",
    });

    expect(markup).toContain("Civil Engineer");
    expect(markup).not.toContain("Department");
    expect(markup).not.toContain("Employment type");
    expect(markup).not.toContain("Location</dt>");
    expect(markup).not.toContain("Closing date");
    expect(markup).not.toContain("Role description");
    expect(markup).not.toContain("Requirements");
  });

  it("uses the actual role description as metadata fallback", async () => {
    mocks.getCareer.mockResolvedValue(career);

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Civil Engineer",
      description: "Verified role description.",
    });
  });

  it("omits blank description metadata", async () => {
    mocks.getCareer.mockResolvedValue({ ...career, description: "" });

    await expect(generateMetadata(pageProps())).resolves.toEqual({
      title: "Civil Engineer",
    });
  });

  it("maps genuine API 404 responses to notFound", async () => {
    mocks.getCareer.mockRejectedValue(new ApiError("http", 404));

    await expect(CareerPage(pageProps())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["server error", new ApiError("http", 500)],
    ["timeout", new ApiError("timeout")],
    ["network failure", new ApiError("network")],
    ["invalid response", new ApiError("invalid_response")],
  ])("preserves %s instead of returning a false 404", async (_label, error) => {
    mocks.getCareer.mockRejectedValue(error);

    await expect(CareerPage(pageProps())).rejects.toBe(error);
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("maps reader-rejected invalid slugs to notFound", async () => {
    mocks.getCareer.mockRejectedValue(
      new ApiQueryError("slug", "must not be blank"),
    );

    await expect(CareerPage(pageProps(" "))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});
