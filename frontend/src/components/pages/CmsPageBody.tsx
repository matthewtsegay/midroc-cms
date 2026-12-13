import type { Metadata } from "next";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { ContentSections } from "@/components/shared/ContentSections";
import { Container } from "@/components/ui/Container";
import type { ContentPageDetail } from "@/lib/api/types";

/** Build page metadata from approved CMS fields only. */
export function buildCmsPageMetadata(
  page: ContentPageDetail,
  fallbackTitle: string,
): Metadata {
  const title = page.seo_title.trim() || page.title.trim() || fallbackTitle;
  const description =
    page.seo_description.trim() || page.introduction.trim();

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  };
}

type CmsPageBodyProps = {
  page: ContentPageDetail;
  /** Label shown in the breadcrumb/title bar (e.g. "About Us", "Corporate"). */
  parentCategory?: string;
  /** Optional breadcrumb trail override for detail/contextual pages. */
  breadcrumbs?: { label: string; href?: string }[];
  /** Optional supporting description shown below the title. */
  subtitle?: string | null;
  /** Optional keyword in the title to render with the Midroc bracket highlight. */
  highlightWord?: string | null;
};

/** Shared renderer for a published CMS page. */
export function CmsPageBody({
  page,
  parentCategory,
  breadcrumbs,
  subtitle,
  highlightWord,
}: CmsPageBodyProps) {
  const introduction = page.introduction.trim();
  const banner = page.banner_image?.trim() ? page.banner_image : null;
  const sections = page.sections ?? [];

  return (
    <InnerPageLayout
      title={page.title}
      subtitle={subtitle}
      highlightWord={highlightWord}
      parentCategory={parentCategory}
      breadcrumbs={breadcrumbs}
      bannerImage={banner}
    >
      <Container>
        {introduction ? (
          <div className="mx-auto max-w-4xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
            <p className="whitespace-pre-line text-lg leading-8 text-ink-muted sm:text-xl">
              {page.introduction}
            </p>
          </div>
        ) : null}

        {sections.length > 0 ? (
          <div className={introduction ? "mt-8 space-y-8 sm:mt-10 lg:space-y-10" : "space-y-8 lg:space-y-10"}>
            <ContentSections
              sections={sections}
              idPrefix="cms-section-heading"
            />
          </div>
        ) : null}

        {!introduction && sections.length === 0 ? (
          <div className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
            <p className="text-ink-muted">
              Published content for this page is not available yet.
            </p>
          </div>
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}

/**
 * Shown when a dedicated CMS route has no published page yet. The copy only
 * describes availability; it never invents corporate content.
 */
export function CmsPageMissing({
  title,
  parentCategory,
  message = "Published content for this page is not available yet.",
}: {
  title: string;
  parentCategory?: string;
  message?: string;
}) {
  return (
    <InnerPageLayout title={title} parentCategory={parentCategory}>
      <Container>
        <div className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
          <p className="text-lg leading-8 text-ink-muted">{message}</p>
        </div>
      </Container>
    </InnerPageLayout>
  );
}

/** Dimension-stable skeleton shared by CMS pages. */
export function CmsPageFallback({
  title = "Loading",
  parentCategory,
}: {
  title?: string;
  parentCategory?: string;
}) {
  return (
    <InnerPageLayout title={title} parentCategory={parentCategory}>
      <Container>
        <div aria-busy="true" className="space-y-6">
          <span className="sr-only">Loading page content.</span>
          <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
            <div className="h-5 w-full animate-pulse rounded bg-line/70" />
            <div className="h-5 w-5/6 animate-pulse rounded bg-line/70" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-line/70" />
          </div>
          <div className="h-48 animate-pulse rounded-2xl border border-neutral-200/80 bg-white shadow-xs sm:rounded-3xl" />
        </div>
      </Container>
    </InnerPageLayout>
  );
}


