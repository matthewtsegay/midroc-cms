import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/errors";
import { getNewsArticle } from "@/lib/api/news";
import { ApiQueryError } from "@/lib/api/query";
import type { NewsArticleDetail, NewsMedia } from "@/lib/api/types";
import {
  NEWS_CONTENT_TYPE_LABELS,
  formatPublishedDate,
} from "@/lib/news-display";

type NewsArticlePageProps = {
  params: Promise<{ slug: string }>;
};

async function loadArticle(slug: string): Promise<NewsArticleDetail> {
  try {
    return await getNewsArticle(slug);
  } catch (error) {
    if (
      (error instanceof ApiError &&
        error.category === "http" &&
        error.status === 404) ||
      (error instanceof ApiQueryError && error.parameter === "slug")
    ) {
      notFound();
    }

    throw error;
  }
}

function NewsMediaItem({ media }: { media: NewsMedia }) {
  if (media.media_type === "IMAGE") {
    if (!media.file?.trim()) {
      return null;
    }

    const caption = media.caption.trim();
    return (
      <figure className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-xs sm:rounded-3xl">
        <div className="relative aspect-[16/10] bg-brand-primary-soft">
          <Image
            src={media.file}
            alt=""
            fill
            sizes="(min-width: 1024px) 70vw, 100vw"
            className="object-cover"
          />
        </div>
        {caption ? (
          <figcaption className="px-4 py-3 text-sm leading-6 text-ink-muted">
            {caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  const externalUrl = media.external_url.trim();
  if (!externalUrl) {
    return null;
  }

  return (
    <p>
      <a
        href={externalUrl}
        className="font-medium text-brand-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
      >
        {media.caption.trim() || "Watch related video"}
      </a>
    </p>
  );
}

export async function generateMetadata({
  params,
}: NewsArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticle(slug);
  const description = article.summary.trim();

  return {
    title: article.title.trim(),
    ...(description ? { description } : {}),
  };
}

export default async function NewsArticlePage({
  params,
}: NewsArticlePageProps) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  const summary = article.summary.trim();
  const body = article.body.trim();
  const publishedDate = formatPublishedDate(article.published_at);
  const media = article.media.filter((item) =>
    item.media_type === "IMAGE"
      ? Boolean(item.file?.trim())
      : Boolean(item.external_url.trim()),
  );

  return (
    <InnerPageLayout
      title={article.title}
      breadcrumbs={[
        { label: "News & Media", href: "/news" },
        { label: article.title },
      ]}
    >
      <Container className="max-w-4xl">
        <article className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-primary">
            {NEWS_CONTENT_TYPE_LABELS[article.content_type]}
          </p>
          {publishedDate ? (
            <time
              dateTime={article.published_at}
              className="mt-3 block text-sm text-ink-muted"
            >
              {publishedDate}
            </time>
          ) : null}
          {summary ? (
            <p className="mt-6 whitespace-pre-line text-lg leading-8 text-ink-muted sm:text-xl">
              {article.summary}
            </p>
          ) : null}

          {body ? (
            <section aria-label="Article" className="mt-10 border-t border-line pt-10">
              <p className="whitespace-pre-line text-base leading-8 text-ink sm:text-lg">
                {article.body}
              </p>
            </section>
          ) : null}

          {media.length > 0 ? (
            <section
              aria-labelledby="news-media-heading"
              className="mt-10 border-t border-line pt-10"
            >
              <h2
                id="news-media-heading"
                className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
              >
                Related media
              </h2>
              <ul role="list" className="mt-8 space-y-6">
                {media.map((item, index) => (
                  <li key={`${item.display_order}-${item.media_type}-${index}`}>
                    <NewsMediaItem media={item} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
      </Container>
    </InnerPageLayout>
  );
}

