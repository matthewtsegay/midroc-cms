import Image from "next/image";

import type { HeroSlide, ProjectList } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";

/**
 * Full-width parallax image divider between Projects and Core Values.
 * Uses an existing Django media image (prefers first hero slide, falls back to first project cover).
 * Desktop: subtle fixed-background/parallax effect where supported.
 * Mobile: normal responsive background image.
 * Height: approximately 280-320px to prevent overlap with neighboring sections.
 */
export function ParallaxDivider({
  heroSlides,
  projects,
}: {
  heroSlides: HeroSlide[];
  projects: ProjectList[];
}) {
  // Find the best image to use for parallax
  const heroImage = heroSlides.find((s) => s.image.trim().length > 0)?.image.trim();
  const projectWithCover = projects.find(
    (p): p is ProjectList & { cover_image: NonNullable<ProjectList["cover_image"]> } =>
      Boolean(p.cover_image?.image?.trim().length),
  );
  const projectCover = projectWithCover?.cover_image.image.trim();
  const imageSrc = heroImage || projectCover;

  if (!imageSrc) {
    return null;
  }

  return (
    <section
      aria-hidden="true"
      className="relative w-full overflow-hidden h-[260px] sm:h-[300px] md:h-[340px]"
    >
      {/* Desktop: fixed background for parallax effect */}
      <div
        className="hidden md:block absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${imageSrc})`,
          backgroundAttachment: "fixed",
        }}
      />

      {/* Mobile: normal background image without fixed attachment */}
      <div className="md:hidden relative h-full w-full">
        <Image
          src={imageSrc}
          alt=""
          fill
          className="object-cover object-center"
          sizes="100vw"
        />
      </div>

      {/* Overlay for better contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-brand-dark/70 via-brand-dark/30 to-transparent"
      />

      {/* Optional: decorative gold accent line at bottom */}
      <Container className="relative z-10 h-full flex items-end pb-8">
        <span
          aria-hidden="true"
          className="w-24 h-1 bg-brand-gold"
        />
      </Container>
    </section>
  );
}