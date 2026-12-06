"use client";

import { useEffect, useRef, useState } from "react";

import type { NewsArticleList } from "@/lib/api/types";

import { NewsCard } from "@/components/shared/NewsCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Latest news and events section with alternating layout and entrance animations.
 * Displays news cards with visual elements and Read More links.
 * Note: The listing API does not expose news images (media is only in the detail endpoint).
 * Images would require N+1 detail fetches, so a branded fallback is used.
 */
export function LatestNewsSection({
  articles,
}: {
  articles: NewsArticleList[];
}) {
  const visibleArticles = articles.slice(0, 5);
  const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set());
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (visibleArticles.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Stagger the visibility of each card
            visibleArticles.forEach((_, index) => {
              setTimeout(() => {
                setVisibleItems((prev) => new Set(prev).add(index));
              }, index * 100);
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -50px 0px" },
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, [visibleArticles]);

  if (articles.length === 0 || visibleArticles.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="latest-news"
      aria-labelledby="latest-news-heading"
      className="bg-white py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <SectionHeading
          id="latest-news-heading"
          title="Latest News and Events"
          align="left"
        />

        <ul
          role="list"
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleArticles.map((article, index) => (
            <li key={`${article.slug}-${index}`} className="h-full">
              <NewsCard
                article={article}
                index={index}
                isVisible={visibleItems.has(index)}
              />
            </li>
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Button href="/news" variant="primary" className="min-w-40">
            View All News
          </Button>
        </div>
      </Container>
    </section>
  );
}