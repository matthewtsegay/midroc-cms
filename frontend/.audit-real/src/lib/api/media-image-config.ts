import type { NextConfig } from "next";

import { getApiBaseUrl } from "./env";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function getMediaImageConfig(
  rawBaseUrl?: string,
): NextConfig["images"] | null {
  if (!rawBaseUrl) {
    return null;
  }

  let baseUrl: URL;

  try {
    baseUrl = new URL(
      getApiBaseUrl({ DJANGO_API_BASE_URL: rawBaseUrl }),
    );
  } catch {
    return null;
  }

  const hostname = baseUrl.hostname.replace(/^\[|\]$/g, "");

  if (!hostname) {
    return null;
  }

  return {
    remotePatterns: [
      {
        protocol: baseUrl.protocol === "http:" ? "http" : "https",
        hostname,
        port: baseUrl.port,
        pathname: "/media/**",
        search: "",
      },
    ],
    ...(LOOPBACK_HOSTS.has(hostname)
      ? { dangerouslyAllowLocalIP: true }
      : {}),
  };
}
