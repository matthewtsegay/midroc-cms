import type { NextConfig } from "next";

import { getMediaImageConfig } from "./src/lib/api/media-image-config";

const mediaImages = getMediaImageConfig(
  process.env.DJANGO_API_BASE_URL?.trim(),
);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  ...(mediaImages ? { images: mediaImages } : {}),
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
