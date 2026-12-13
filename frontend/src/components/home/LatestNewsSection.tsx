"use client";

import Link from "next/link";

import type { NewsArticleDetail } from "@/lib/api/types";

import { NewsCard } from "@/components/shared/NewsCard";
import { Container } from "@/components/ui/Container";
import { ScrollRevealList } from "@/components/ui/ScrollRevealList";
import { revealItemClassName, revealItemStyle } from "@/components/ui/scroll-reveal";

/**
 * Latest news section (homepage).
 * Editorial 3-column card layout: image on top, date/title below.
 */
export function LatestNewsSection({
  articles,
}: {
  articles: NewsArticleDetail[];
}) {
  const visibleArticles = articles.slice(0, 3);

  if (articles.length === 0 || visibleArticles.length === 0) {
    return null;
  }

  return (
    <section
      id="latest-news"
      aria-labelledby="latest-news-heading"
      className="bg-background py-10 sm:py-14 lg:py-16"
    >
      <Container className="px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span aria-hidden="true" className="mb-4 block h-1 w-14 rounded-full bg-brand-gold" />
            <h2
              id="latest-news-heading"
              className="text-3xl font-semibold tracking-[-0.03em] text-[#0C1511] sm:text-4xl lg:text-[2.75rem]"
            >
              Latest news
            </h2>
          </div>

          <Link
            href="/news"
            className="inline-flex w-fit items-center text-sm font-medium text-[#143D29] underline decoration-[#143D29]/30 underline-offset-4 transition-colors hover:text-[#0C1511] hover:decoration-[#143D29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:text-base"
          >
            All articles
          </Link>
        </div>

        <ScrollRevealList
          role="list"
          className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
          staggerMs={120}
          y={32}
          durationMs={600}
          threshold={0.12}
        >
          {visibleArticles.map((article, index) => (
            <li
              key={`${article.slug || article.title}-${index}`}
              data-revealed="true"
              className={revealItemClassName}
              style={revealItemStyle(index, 120, 600)}
            >
              <NewsCard article={article} />
            </li>
          ))}
        </ScrollRevealList>
      </Container>
    </section>
  );
}