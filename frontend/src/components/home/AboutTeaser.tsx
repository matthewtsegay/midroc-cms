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
      className="bg-white py-20 sm:py-24 lg:py-28"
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
              <p className="mt-6 max-w-2xl whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg sm:leading-9">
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
            <div className="relative aspect-[5/4] overflow-hidden rounded-xl border border-line/80 bg-brand-primary-soft shadow-[0_16px_40px_rgba(21,57,47,0.12)]">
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
