import { describe, expect, it } from "vitest";

import { getMediaImageConfig } from "./media-image-config";

describe("getMediaImageConfig", () => {
  it("allows only HTTPS media from a valid non-local API origin", () => {
    expect(getMediaImageConfig("https://api.example.com/api")).toEqual({
      remotePatterns: [
        {
          protocol: "https",
          hostname: "api.example.com",
          port: "",
          pathname: "/media/**",
          search: "",
        },
      ],
    });
  });

  it("allows HTTP only for loopback API media", () => {
    expect(getMediaImageConfig("http://127.0.0.1:8000/api")).toEqual({
      remotePatterns: [
        {
          protocol: "http",
          hostname: "127.0.0.1",
          port: "8000",
          pathname: "/media/**",
          search: "",
        },
      ],
      dangerouslyAllowLocalIP: true,
    });
  });

  it.each([
    undefined,
    "",
    "not-a-url",
    "http://api.example.com/api",
    "https://api.example.com/",
  ])("closes remote image configuration for invalid API URLs: %s", (url) => {
    expect(getMediaImageConfig(url)).toBeNull();
  });
});
