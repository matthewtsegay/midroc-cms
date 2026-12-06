import type { HomeAboutTeaser } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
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

  return (
    <section
      id="about-us"
      aria-labelledby="about-us-heading"
      className="bg-white py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <SectionHeading
          id="about-us-heading"
          title={teaser.title}
          align="left"
        />

        {introduction ? (
          <div className="mt-8 max-w-3xl">
            <p className="text-base leading-8 text-ink-muted sm:text-lg sm:leading-9 whitespace-pre-line">
              {introduction}
            </p>
          </div>
        ) : null}

        {hasHref ? (
          <div className="mt-10">
            <Button
              href={teaser.href}
              variant="primary"
              className="min-w-40"
            >
              Read More
            </Button>
          </div>
        ) : null}
      </Container>
    </section>
  );
}