import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet } from "./client";
import { ApiError } from "./errors";
import { getHealth } from "./health";

describe("apiGet and getHealth", () => {
  beforeEach(() => {
    process.env.DJANGO_API_BASE_URL = "http://127.0.0.1:8000/api";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.DJANGO_API_BASE_URL;
  });

  it("returns JSON on success and requests the joined /api URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ({ hello: "world" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiGet<{ hello: string }>("/v1/home/")).resolves.toEqual({
      hello: "world",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/v1/home/",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
        signal: expect.any(AbortSignal),
        headers: expect.objectContaining({
          Accept: "application/json",
        }),
      }),
    );
  });

  it("does not retain or expose sensitive backend error bodies", async () => {
    const secret = "SECRET-DJANGO-RESPONSE-BODY";
    const text = vi.fn().mockResolvedValue(secret);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
      text,
    });
    vi.stubGlobal("fetch", fetchMock);

    const error = await apiGet("/v1/pages/missing/").catch(
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ category: "http", status: 404 });
    expect(error).not.toHaveProperty("body");
    expect(text).not.toHaveBeenCalled();
    expect(String(error)).not.toContain(secret);
  });

  it("reports timeouts distinctly without exposing fetch details", async () => {
    const internalDetail = "socket hang up: internal connection detail";
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new Error(internalDetail));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const error = await apiGet("/v1/home/", { timeoutMs: 10 }).catch(
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ category: "timeout", status: null });
    expect(String(error)).not.toContain(internalDetail);
  });

  it("reports ordinary connection failures safely", async () => {
    const internalDetail = "connect ECONNREFUSED 127.0.0.1:8000";
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new Error(internalDetail));
    vi.stubGlobal("fetch", fetchMock);

    const error = await apiGet("/v1/home/").catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ category: "network", status: null });
    expect(String(error)).not.toContain(internalDetail);
  });

  it("reports invalid JSON responses safely", async () => {
    const internalDetail = "Unexpected token < in JSON";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => {
        throw new SyntaxError(internalDetail);
      },
    });
    vi.stubGlobal("fetch", fetchMock);

    const error = await apiGet("/v1/home/").catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ category: "invalid_response", status: null });
    expect(String(error)).not.toContain(internalDetail);
  });

  it("getHealth calls /api/health/ and returns the probe payload", async () => {
    const payload = { status: "ok", message: "Healthy" };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => payload,
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getHealth()).resolves.toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/health/",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
      }),
    );
  });
});
