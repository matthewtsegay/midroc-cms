import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPageBody, buildCmsPageMetadata } from "@/components/pages/CmsPageBody";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { ContentSections } from "@/components/shared/ContentSections";
import { ValueCard } from "@/components/shared/ValueCard";
import { getCoreValues } from "@/lib/api/company";
import { isMissingResourceError } from "@/lib/api/missing-resource";
import { getContentPage, getOptionalContentPage } from "@/lib/api/pages";
import type { ContentPageDetail, CoreValue } from "@/lib/api/types";

const CORE_VALUES_SLUGS = new Set(["core-values", "our-core-values"]);
// Map friendly/legacy route slugs to actual CMS slugs (no content invented).
const CMS_SLUG_ALIASES: Record<string, string> = {
  "vision-mission": "our-vision-and-mission",
  "our-vision-mission": "our-vision-and-mission",
};

function resolveCmsSlug(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  return CMS_SLUG_ALIASES[normalized] ?? normalized;
}

async function loadPublishedPage(slug: string): Promise<ContentPageDetail> {
  try {
    return await getContentPage(slug);
  } catch (error) {
    if (isMissingResourceError(error)) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const normalized = slug.trim().toLowerCase();

  if (CORE_VALUES_SLUGS.has(normalized)) {
    const page = await getOptionalContentPage("our-core-values");
    if (page) return buildCmsPageMetadata(page, "Our Core Values");
    return { title: "Our Core Values", description: "The principles that guide how we work and deliver." };
  }

  try {
    const page = await getContentPage(resolveCmsSlug(slug));
    return buildCmsPageMetadata(page, "Page");
  } catch {
    return { title: "Page" };
  }
}

async function renderCoreValuesPage() {
  const [page, valuesResult] = await Promise.all([
    getOptionalContentPage("our-core-values"),
    getCoreValues({ page_size: "50" }),
  ]);

  const values: CoreValue[] = [...valuesResult.results].sort(
    (a, b) => a.display_order - b.display_order,
  );

  const title = page?.title?.trim() || "Our Core Values";
  const subtitle =
    page?.introduction?.trim() ||
    "The principles that guide how we build, collaborate, and deliver lasting value.";

  return (
    <InnerPageLayout title={title} parentCategory="About Us" subtitle={subtitle} padded={false}>
      <div className="bg-[#F8F9F7] py-10 sm:py-14">
        <Container>
          {values.length > 0 ? (
            <ul role="list" className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {values.map((value, index) => (
                <li key={`${value.slug || value.title}-${index}`} className="h-full">
                  <ValueCard value={value} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
              No core values have been published yet.
            </p>
          )}

          {page?.sections?.length ? (
            <div className="mt-8 space-y-8 lg:space-y-10">
              <ContentSections sections={page.sections} idPrefix="core-values-section-heading" />
            </div>
          ) : null}
        </Container>
      </div>
    </InnerPageLayout>
  );
}

export default async function CmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalized = slug.trim().toLowerCase();

  if (CORE_VALUES_SLUGS.has(normalized)) {
    return await renderCoreValuesPage();
  }

  const page = await loadPublishedPage(resolveCmsSlug(slug));
  return <CmsPageBody page={page} />;
}
