import "server-only";

import { cache } from "react";

import { apiGet } from "./client";
import { isMissingResourceError } from "./missing-resource";
import { encodeSlug } from "./query";
import type { ContentPageDetail } from "./types";

/** Request-scoped reader for a published CMS page by slug. */
export const getContentPage = cache(
  async (slug: string): Promise<ContentPageDetail> =>
    apiGet<ContentPageDetail>(`/v1/pages/${encodeSlug(slug)}/`),
);

/**
 * Request-scoped reader for a published CMS page that may not exist yet.
 *
 * Dedicated corporate routes use this so they can show an explicit empty
 * state instead of turning a not-yet-published page into a 404.
 */
export async function getOptionalContentPage(
  slug: string,
): Promise<ContentPageDetail | null> {
  try {
    return await getContentPage(slug);
  } catch (error) {
    if (isMissingResourceError(error)) {
      return null;
    }
    throw error;
  }
}
