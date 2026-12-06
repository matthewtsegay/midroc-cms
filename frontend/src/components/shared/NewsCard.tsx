"use client";

import Link from "next/link";
import Image from "next/image";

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

interface NewsCardProps {
  article: NewsArticleList;
  index?: number;
  isVisible?: boolean;
  media?: {
    file: string | null;
    external_url: string;
    caption: string;
    media_type: "IMAGE" | "VIDEO";
  } | null;
}

export function NewsCard({
  article,
  index = 0,
  isVisible = true,
  media = null,
}: NewsCardProps) {
  const publishedDate = formatPublishedDate(article.published_at);
  const isEven = index % 2 === 0;
  const hasMedia = media?.file || media?.external_url;
  const mediaSrc = media?.file || media?.external_url;

  const card = (
    <Card
      className="relative flex h-full flex-col overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(21,57,47,0.14)] motion-reduce:transition-none group"
    >
      <div className={`flex flex-col ${isEven ? "sm:flex-row" : "sm:flex-row-reverse"} gap-6`}>
        {/* Image/Media side - alternating left/right */}
        <div
          className="relative flex-shrink-0 w-full sm:w-1/2 aspect-video sm:aspect-auto min-h-[200px] bg-brand-primary-soft overflow-hidden"
        >
          {hasMedia ? (
            <Image
              src={mediaSrc!}
              alt={media?.caption || article.title}
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          ) : (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(201,162,39,0.15),transparent_60%),linear-gradient(135deg,var(--color-brand-primary)_0%,var(--color-brand-dark)_100%)]"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-6xl font-bold text-brand-gold/20 select-none">
                  {NEWS_CONTENT_TYPE_LABELS[article.content_type]}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Content side - alternating right/left */}
        <div className="flex flex-1 flex-col p-6 justify-center">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
              {NEWS_CONTENT_TYPE_LABELS[article.content_type]}
            </span>
            {publishedDate ? (
              <time
                dateTime={article.published_at}
                className="text-xs font-medium text-ink-muted whitespace-nowrap"
              >
                {publishedDate}
              </time>
            ) : null}
          </div>

          <h3 className="mt-4 text-xl font-semibold leading-snug tracking-tight text-brand-dark">
            {article.title}
          </h3>

          {article.summary.trim() ? (
            <p className="mt-4 line-clamp-3 text-sm leading-6 text-ink-muted">
              {article.summary}
            </p>
          ) : null}

          <div className="mt-auto pt-6">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-gold transition-colors group-hover:gap-2.5">
              Read More
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4 transition-transform duration-200 motion-reduce:transition-none"
              >
                <path
                  d="M4 10h11m-4-4 4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </Card>
  );

  return article.slug.trim() ? (
    <Link
      href={`/news/${encodeURIComponent(article.slug)}`}
      className={`block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background ${isVisible ? "animate-news-enter" : ""}`}
      style={{
        animationDuration: "600ms",
        animationTimingFunction: "ease-out",
        animationDelay: `${index * 100}ms`,
        animationFillMode: "forwards",
      } as React.CSSProperties}
    >
      {card}
    </Link>
  ) : (
    <div
      className={`${isVisible ? "animate-news-enter" : ""}`}
      style={{
        animationDuration: "600ms",
        animationTimingFunction: "ease-out",
        animationDelay: `${index * 100}ms`,
        animationFillMode: "forwards",
      } as React.CSSProperties}
    >
      {card}
    </div>
  );
}