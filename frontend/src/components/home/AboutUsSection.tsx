import type { HomeAboutTeaser } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Container } from "@/components/ui/Container";

/**
 * About Us section - separate standalone section after the slogan.
 * Uses actual Django CMS content from the about_teaser API.
 */
export function AboutUsSection({ teaser }: { teaser: HomeAboutTeaser | null }) {
  if (!teaser) {
    return null;
  }

  const introduction = teaser.introduction.trim();
  const hasHref = teaser.href.trim().length > 0;
  const bannerImage = teaser.banner_image?.trim();

  return (
    <section
      id="about-us"
      aria-labelledby="about-us-heading"
      className="bg-background py-10 sm:py-14 lg:py-16"
    >
      <Container className="px-4 sm:px-6">
        {/* Section heading outside the white card */}
        <SectionHeading
          id="about-us-heading"
          title={teaser.title}
          align="left"
          className="mb-6 sm:mb-8"
        />

        {/* White card with two-column layout */}
        <div className="rounded-2xl sm:rounded-3xl border border-neutral-200/80 bg-white shadow-xs p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Text + Read More link */}
            <div className="lg:col-span-7">
              {introduction ? (
                <p className="text-[#3F4743] leading-relaxed sm:text-lg">
                  {introduction}
                </p>
              ) : null}

              {hasHref ? (
                <a
                  href={teaser.href}
                  className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D29] underline decoration-[#143D29] underline-offset-4 transition-colors hover:text-[#0C1511] hover:decoration-[#D9A826]"
                >
                  Read More
                  <span aria-hidden="true" className="transition-transform duration-200 hover:translate-x-1">
                    ↗
                  </span>
                </a>
              ) : null}
            </div>

            {/* Right Column: API-fetched image */}
            {bannerImage && (
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl sm:rounded-2xl bg-neutral-100">
                  <img
                    src={bannerImage}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}