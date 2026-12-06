import Image from "next/image";

import type { HomeAboutTeaser } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Homepage About teaser. The API `href` is used as-is; this section does not
 * substitute an invented `/about` destination.
 */
export function AboutTeaser({ teaser }: { teaser: HomeAboutTeaser | null }) {
  if (!teaser) {
    return null;
  }

  const banner = teaser.banner_image?.trim();
  const introduction = teaser.introduction.trim();
  const hasHref = teaser.href.trim().length > 0;

  return (
    <section
      id="about"
      aria-labelledby="about-teaser-heading"
      className="bg-surface py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <div
          className={`grid items-center gap-10 ${
            banner ? "lg:grid-cols-2 lg:gap-16" : ""
          }`}
        >
          <div
            className={
              banner ? "" : "mx-auto max-w-3xl text-center"
            }
          >
            <SectionHeading
              id="about-teaser-heading"
              title={teaser.title}
              align={banner ? "left" : "center"}
            />

            {introduction ? (
              <p className="mt-6 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
                {introduction}
              </p>
            ) : null}

            {hasHref ? (
              <Button
                href={teaser.href}
                variant="primary"
                className="mt-8"
              >
                Learn more
              </Button>
            ) : null}
          </div>

          {banner ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-brand-primary-soft">
              <Image
                src={banner}
                alt=""
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-5 left-5 h-1 w-16 rounded-full bg-brand-gold"
              />
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
