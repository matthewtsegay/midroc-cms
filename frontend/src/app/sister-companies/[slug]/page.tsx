import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { ContentSections } from "@/components/shared/ContentSections";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getSisterCompany } from "@/lib/api/company";
import { isMissingResourceError } from "@/lib/api/missing-resource";
import type { SisterCompanyDetail } from "@/lib/api/types";

type SisterCompanyPageProps = {
  params: Promise<{ slug: string }>;
};

async function loadSisterCompany(
  slug: string,
): Promise<SisterCompanyDetail> {
  try {
    return await getSisterCompany(slug);
  } catch (error) {
    if (isMissingResourceError(error)) {
      notFound();
    }

    throw error;
  }
}

export async function generateMetadata({
  params,
}: SisterCompanyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const company = await loadSisterCompany(slug);
  const title = company.seo_title.trim() || company.name.trim();
  const description =
    company.seo_description.trim() || company.description.trim();

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  };
}

export default async function SisterCompanyPage({
  params,
}: SisterCompanyPageProps) {
  const { slug } = await params;
  const company = await loadSisterCompany(slug);
  const logo = company.logo?.trim() ? company.logo : null;
  const banner = company.banner_image?.trim() ? company.banner_image : null;
  const description = company.description.trim();
  const website = company.website_url.trim();
  const sections = company.sections ?? [];

  return (
    <InnerPageLayout
      title={company.name}
      breadcrumbs={[
        { label: "Sister Companies", href: "/sister-companies" },
        { label: company.name },
      ]}
      bannerImage={banner}
    >
      <Container>
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="min-w-0">
            {logo ? (
              <div className="relative h-20 w-56">
                <Image
                  src={logo}
                  alt={`${company.name} logo`}
                  fill
                  sizes="224px"
                  className="object-contain object-left"
                />
              </div>
            ) : null}
            {description ? (
              <p className={`${logo ? "mt-6" : ""} whitespace-pre-line text-lg leading-8 text-ink-muted sm:text-xl`}>
                {company.description}
              </p>
            ) : null}
            {website ? (
              <Button
                href={website}
                openInNewTab
                className="mt-8"
              >
                Visit website
              </Button>
            ) : null}
          </div>

          {banner ? (
            <div
              aria-hidden="true"
              className="relative aspect-[16/10] overflow-hidden rounded-[20px] border border-line/60 bg-brand-primary-soft shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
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
        </div>
        </div>

        {sections.length > 0 ? (
          <div className="mt-8 space-y-6">
            <ContentSections
              sections={sections}
              idPrefix="company-section-heading"
            />
          </div>
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}

