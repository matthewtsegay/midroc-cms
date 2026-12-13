import type { NewsContentType } from "@/lib/api/types";

export const NEWS_CONTENT_TYPE_LABELS: Record<NewsContentType, string> = {
  NEWS: "News",
  EVENT: "Event",
};

const PUBLISHED_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Format a published timestamp in UTC without depending on the runtime locale. */
export function formatPublishedDate(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return PUBLISHED_DATE_FORMATTER.format(date);
}
