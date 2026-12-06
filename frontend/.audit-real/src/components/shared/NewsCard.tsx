import Link from "next/link";

import type { NewsArticleList, NewsContentType } from "@/lib/api/types";

import { Card } from "@/components/ui/Card";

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

export function formatPublishedDate(value: string): string | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return PUBLISHED_DATE_FORMATTER.format(date);
}

export function NewsCard({ article }: { article: NewsArticleList }) {
  const publishedDate = formatPublishedDate(article.published_at);

  const card = (
    <Card className="flex h-full flex-col p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
          {NEWS_CONTENT_TYPE_LABELS[article.content_type]}
        </span>
        {publishedDate ? (
          <time
            dateTime={article.published_at}
            className="text-xs font-medium text-ink-muted"
          >
            {publishedDate}
          </time>
        ) : null}
      </div>

      <h3 className="mt-5 text-xl font-semibold leading-snug tracking-tight text-brand-dark">
        {article.title}
      </h3>

      {article.summary.trim() ? (
        <p className="mt-4 line-clamp-4 text-sm leading-6 text-ink-muted">
          {article.summary}
        </p>
      ) : null}

      <div aria-hidden="true" className="mt-auto pt-6">
        <span className="block h-px w-12 bg-brand-gold" />
      </div>
    </Card>
  );

  return article.slug.trim() ? (
    <Link
      href={`/news/${encodeURIComponent(article.slug)}`}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {card}
    </Link>
  ) : (
    card
  );
}
