import type { NextConfig } from "next";

import { getMediaImageConfig } from "./src/lib/api/media-image-config";

const mediaImages = getMediaImageConfig(
  process.env.DJANGO_API_BASE_URL?.trim(),
);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    ...(mediaImages ?? {}),
    remotePatterns: [
      ...(mediaImages?.remotePatterns ?? []),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
        search: "",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
