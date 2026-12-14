import type { Metadata } from "next";

import { CmsPageBody, buildCmsPageMetadata } from "@/components/pages/CmsPageBody";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { getOptionalContentPage } from "@/lib/api/pages";

const CMS_SLUG = "our-major-goals";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getOptionalContentPage(CMS_SLUG);
  if (!page) return { title: "Our Major Goals" };
  return buildCmsPageMetadata(page, "Our Major Goals");
}

export default async function MajorGoalsPage() {
  const page = await getOptionalContentPage(CMS_SLUG);

  if (!page) {
    return (
      <InnerPageLayout
        title="Our Major Goals"
        parentCategory="About Us"
        subtitle="Strategic goals guiding our work and long-term direction."
      >
        <Container>
          <p className="rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
            This page content has not been published in the CMS yet. Please publish a Content Page with slug
            <span className="mx-1 font-semibold text-ink">&quot;{CMS_SLUG}&quot;</span>
            in Django Admin.
          </p>
        </Container>
      </InnerPageLayout>
    );
  }

  return <CmsPageBody page={page} parentCategory="About Us" />;
}