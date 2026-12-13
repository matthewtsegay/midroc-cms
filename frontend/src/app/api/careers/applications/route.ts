import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import { joinApiUrl } from "@/lib/api/url";

const MAX_CV_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { detail: "Invalid form submission." },
      { status: 400 },
    );
  }

  const cv = formData.get("cv");
  if (cv instanceof File) {
    if (cv.size > MAX_CV_BYTES) {
      return NextResponse.json(
        { detail: "CV file size must be 5 MB or less.", errors: { cv: "CV file size must be 5 MB or less." } },
        { status: 400 },
      );
    }
    const name = cv.name.toLowerCase();
    const type = (cv.type || "").toLowerCase();
    if (!name.endsWith(".pdf") || (type && !type.includes("pdf") && type !== "application/octet-stream")) {
      return NextResponse.json(
        { detail: "CV must be a PDF file.", errors: { cv: "CV must be a PDF file." } },
        { status: 400 },
      );
    }
  }

  let upstreamUrl: string;
  try {
    upstreamUrl = joinApiUrl(getApiBaseUrl(), "/v1/careers/applications/");
  } catch {
    return NextResponse.json(
      { detail: "Application service is not configured." },
      { status: 500 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { detail: "Could not reach the application service. Please try again." },
      { status: 502 },
    );
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await upstream.json().catch(() => null) : null;

  if (!upstream.ok) {
    const errors =
      data && typeof data === "object" && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : undefined;
    const detail =
      errors && typeof errors.detail === "string"
        ? errors.detail
        : upstream.status === 429
          ? "Too many submissions. Please try again later."
          : "We could not submit your application. Please review the form and try again.";

    return NextResponse.json(
      { detail, errors: errors && typeof errors.detail !== "string" ? errors : undefined },
      { status: upstream.status },
    );
  }

  return NextResponse.json(data ?? { ok: true }, { status: 201 });
}
