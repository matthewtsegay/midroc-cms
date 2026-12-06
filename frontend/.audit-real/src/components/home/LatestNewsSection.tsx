import type { NewsArticleList } from "@/lib/api/types";

import { NewsCard } from "@/components/shared/NewsCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Latest news and events. The list contract has no media field, so cards are
 * text-only and link to details by their backend-provided slugs.
 */
export function LatestNewsSection({
  articles,
}: {
  articles: NewsArticleList[];
}) {
  if (articles.length === 0) {
    return null;
  }

  const visibleArticles = articles.slice(0, 5);

  return (
    <section
      id="latest-news"
      aria-labelledby="latest-news-heading"
      className="border-t border-line bg-surface-raised py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <SectionHeading
          id="latest-news-heading"
          title="Latest News and Events"
        />

        <ul
          role="list"
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleArticles.map((article, index) => (
            <li key={`${article.slug}-${index}`} className="h-full">
              <NewsCard article={article} />
            </li>
          ))}
        </ul>

        <div className="mt-8 flex justify-center">
          <Button href="/news" variant="primary">
            View All News
          </Button>
        </div>
      </Container>
    </section>
  );
}
