"use client";

import Link from "next/link";
import Image from "next/image";

import type { NewsArticleDetail, NewsArticleList, NewsMedia } from "@/lib/api/types";
import {
  NEWS_CONTENT_TYPE_LABELS,
  formatPublishedDate,
} from "@/lib/news-display";
import { calculateReadingTime, formatReadingTime } from "@/lib/utils/reading-time";

function getArticleImage(media: NewsMedia[] | undefined): { src: string; alt: string } | null {
  if (!media) return null;
  const imageMedia = media.find(
    (item) => item.media_type === "IMAGE" && (item.file || item.external_url),
  );
  if (!imageMedia) return null;
  const src = imageMedia.file || imageMedia.external_url;
  if (!src) return null;
  return { src, alt: imageMedia.caption.trim() || "" };
}

// Accept both list and detail types
type NewsCardArticle = NewsArticleList | NewsArticleDetail;

function getBody(article: NewsCardArticle): string {
  if ("body" in article && typeof article.body === "string") {
    return article.body;
  }
  return "";
}

function getMedia(article: NewsCardArticle): NewsMedia[] | undefined {
  if ("media" in article && Array.isArray(article.media)) {
    return article.media;
  }
  return undefined;
}

/**
 * News & Events card.
 * - vertical (default): editorial layout used on homepage (image top, content below).
 * - horizontal: 50/50 image/content layout for wider listing contexts.
 */
export function NewsCard({
  article,
  layout = "vertical",
}: {
  article: NewsCardArticle;
  layout?: "vertical" | "horizontal";
}) {
  const publishedDate = formatPublishedDate(article.published_at);
  const contentType = NEWS_CONTENT_TYPE_LABELS[article.content_type];
  const href = article.slug ? `/news/${article.slug}` : "/news";
  const body = getBody(article);
  const media = getMedia(article);
  const readingTime = formatReadingTime(calculateReadingTime(body));
  const articleImage = getArticleImage(media);

  const horizontal = layout === "horizontal";

  if (horizontal) {
    return (
      <article className="h-full">
        <Link
          href={href}
          aria-label={`Read article: ${article.title}`}
          className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line/60 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:flex-row"
        >
          <div className="relative md:w-1/2 md:self-stretch">
            <div className="p-3 sm:p-4 md:h-full">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border-[5px] border-white bg-brand-primary-soft shadow-[0_12px_24px_-10px_rgba(15,23,42,0.35)] ring-1 ring-black/5 transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-0.5 md:aspect-auto md:h-full md:min-h-[220px]">
                {articleImage ? (
                  <Image
                    src={articleImage.src}
                    alt={articleImage.alt}
                    fill
                    sizes="(min-width: 1024px) 28vw, (min-width: 768px) 45vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.02] motion-reduce:transition-none"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(224,153,0,0.16),transparent_55%),linear-gradient(135deg,#e8f4ee_0%,#dbe8e3_100%)]">
                    <span className="select-none text-4xl font-bold tracking-tight text-brand-gold/20 sm:text-5xl">{contentType}</span>
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-brand-primary shadow-sm backdrop-blur-sm">{contentType}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center p-5 pt-1 md:w-1/2 md:p-6 md:pl-2 lg:p-7 lg:pl-3">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#143D29]">
              {publishedDate ? <time dateTime={article.published_at}>{publishedDate}</time> : null}
              {publishedDate ? <span className="text-line" aria-hidden="true">|</span> : null}
              <span className="flex items-center gap-1.5">
                <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {readingTime}
              </span>
            </div>
            <h3 className="text-lg font-semibold leading-snug tracking-tight text-[#0C1511] transition-colors duration-300 group-hover:text-brand-primary sm:text-xl">{article.title}</h3>
            {article.summary?.trim() ? <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#3F4743]">{article.summary}</p> : null}
            <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#143D29]">
              <span className="underline decoration-[#143D29]/30 underline-offset-4 transition-colors group-hover:decoration-[#143D29]">Read More</span>
              <svg aria-hidden="true" className="h-4 w-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-reduce:transition-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  // Vertical editorial card (homepage / default): image on top, content below.
  return (
    <article className="h-full">
      <Link
        href={href}
        aria-label={`Read article: ${article.title}`}
        className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line/60 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#eef1f3]">
          {articleImage ? (
            <Image
              src={articleImage.src}
              alt={articleImage.alt}
              fill
              sizes="(min-width: 1024px) 32vw, (min-width: 768px) 48vw, 100vw"
              className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04] motion-reduce:transition-none"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,#eef3f2_0%,#e3e9e6_100%)]">
              <span className="select-none text-4xl font-bold tracking-tight text-brand-primary/10 sm:text-5xl">{contentType}</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col bg-white px-5 py-5 sm:px-6 sm:py-6">
          {publishedDate ? (
            <time dateTime={article.published_at} className="text-sm font-medium text-[#143D29]">
              {publishedDate}
            </time>
          ) : null}

          <h3 className="mt-3 text-xl font-semibold leading-[1.4] tracking-tight text-[#0C1511] transition-colors duration-300 group-hover:text-brand-primary sm:text-[1.35rem]">
            <span className="line-clamp-2">{article.title}</span>
          </h3>
        </div>
      </Link>
    </article>
  );
}