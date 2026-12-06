import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import { encodeSlug } from "./query";
import type { ContentPageDetail } from "./types";

/** Request-scoped reader for a published CMS page by slug. */
export const getContentPage = cache(
  async (slug: string): Promise<ContentPageDetail> =>
    apiGet<ContentPageDetail>(`/v1/pages/${encodeSlug(slug)}/`),
);
