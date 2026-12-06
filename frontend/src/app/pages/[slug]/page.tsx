import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/errors";
import { getContentPage } from "@/lib/api/pages";
import { ApiQueryError } from "@/lib/api/query";
import type { ContentPageDetail, ContentSection } from "@/lib/api/types";

type CmsPageProps = {
  params: Promise<{ slug: string }>;
};

async function loadPublishedPage(slug: string): Promise<ContentPageDetail> {
  try {
    return await getContentPage(slug);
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

function CmsContentSection({
  section,
  index,
}: {
  section: ContentSection;
  index: number;
}) {
  const heading = section.heading.trim();
  const body = section.body.trim();
  const imageSource =
    section.layout_type !== "TEXT_ONLY" && section.image?.trim()
      ? section.image
      : null;
  const imageAlt = section.image_alt.trim();
  const hasAccessibleImage = Boolean(imageSource && imageAlt);

  if (!heading && !body && !hasAccessibleImage) {
    return null;
  }

  const headingId = `cms-section-heading-${index}`;
  const text = (
    <div className="min-w-0">
      {heading ? (
        <h2
          id={headingId}
          className="text-2xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-3xl"
        >
          {section.heading}
        </h2>
      ) : null}
      {body ? (
        <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
          {section.body}
        </p>
      ) : null}
    </div>
  );
  const image = imageSource && imageAlt ? (
    <figure className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-brand-primary-soft">
      <Image
        src={imageSource}
        alt={imageAlt}
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover"
      />
    </figure>
  ) : null;
  const imageFirst = section.layout_type === "IMAGE_LEFT";
  const columns =
    image &&
    (section.layout_type === "TWO_COLUMNS" ||
      section.layout_type === "IMAGE_LEFT" ||
      section.layout_type === "IMAGE_RIGHT");

  return (
    <section
      aria-labelledby={heading ? headingId : undefined}
      className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:p-10"
    >
      <div
        className={
          columns
            ? "grid items-center gap-8 lg:grid-cols-2 lg:gap-12"
            : "flex flex-col gap-8"
        }
      >
        {imageFirst ? image : null}
        {text}
        {!imageFirst ? image : null}
      </div>
    </section>
  );
}

export async function generateMetadata({
  params,
}: CmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPublishedPage(slug);
  const title = page.seo_title.trim() || page.title.trim();
  const description =
    page.seo_description.trim() || page.introduction.trim();

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  };
}

function CmsPageFallback() {
  return (
    <article aria-busy="true" className="flex-1">
      <span className="sr-only">Loading page content…</span>
      <header className="bg-white">
        <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="space-y-5">
            <div className="h-10 w-3/4 animate-pulse rounded bg-line sm:h-12" />
            <div className="h-5 w-full animate-pulse rounded bg-line" />
            <div className="h-5 w-5/6 animate-pulse rounded bg-line" />
          </div>
          <div className="aspect-[16/10] animate-pulse rounded-2xl bg-brand-primary-soft" />
        </Container>
      </header>
      <Container className="py-10 sm:py-14 lg:py-16">
        <div className="h-48 animate-pulse rounded-2xl bg-line" />
      </Container>
    </article>
  );
}

async function MetadataRuntimeMarker() {
  await connection();
  return null;
}

export async function CmsPageContent({ params }: CmsPageProps) {
  const { slug } = await params;
  const page = await loadPublishedPage(slug);
  const introduction = page.introduction.trim();
  const banner = page.banner_image?.trim() ? page.banner_image : null;
  const sections = page.sections ?? [];

  return (
    <article className="flex-1">
      <header className="bg-white">
        <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="max-w-3xl">
            <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-5xl lg:text-6xl">
              {page.title}
            </h1>
            {introduction ? (
              <p className="mt-6 whitespace-pre-line text-lg leading-8 text-ink-muted sm:text-xl">
                {page.introduction}
              </p>
            ) : null}
          </div>

          {banner ? (
            <div
              aria-hidden="true"
              className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-primary-soft"
            >
              <Image
                src={banner}
                alt=""
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          ) : null}
        </Container>
      </header>

      {sections.length > 0 ? (
        <div className="py-10 sm:py-14 lg:py-16">
          <Container>
            <div className="space-y-6">
              {sections.map((section, index) => (
                <CmsContentSection
                  key={`${section.display_order}-${index}`}
                  section={section}
                  index={index}
                />
              ))}
            </div>
          </Container>
        </div>
      ) : null}
    </article>
  );
}

export default function CmsPage(props: CmsPageProps) {
  return (
    <>
      <Suspense fallback={<CmsPageFallback />}>
        <CmsPageContent {...props} />
      </Suspense>
      <Suspense fallback={null}>
        <MetadataRuntimeMarker />
      </Suspense>
    </>
  );
}
