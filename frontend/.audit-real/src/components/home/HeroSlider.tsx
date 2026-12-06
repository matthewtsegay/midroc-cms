"use client";

import Image from "next/image";
import { useState } from "react";

import type { HeroSlide, SiteProfile } from "@/lib/api/types";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

function GoldRule() {
  return (
    <span
      aria-hidden="true"
      className="block h-1 w-14 rounded-full bg-brand-gold"
    />
  );
}

function SlideControls({
  count,
  activeIndex,
  onPrevious,
  onNext,
  onSelect,
}: {
  count: number;
  activeIndex: number;
  onPrevious: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-5">
      <div className="flex items-center gap-2">
        {Array.from({ length: count }, (_, index) => {
          const isActive = index === activeIndex;

          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={isActive ? "true" : undefined}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
            >
              <span
                aria-hidden="true"
                className={`block h-1.5 rounded-full transition-[width,background-color] motion-reduce:transition-none ${
                  isActive
                    ? "w-10 bg-brand-gold"
                    : "w-4 bg-white/40 hover:bg-white/70"
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrevious}
          aria-label="Previous slide"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
          >
            <path
              d="m15 5-7 7 7 7"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next slide"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
          >
            <path
              d="m9 5 7 7-7 7"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

function BrandFallback({ siteProfile }: { siteProfile: SiteProfile | null }) {
  const companyName = siteProfile?.company_name.trim() || "Midroc";
  const tagline = siteProfile?.tagline.trim() ?? "";
  const description = siteProfile?.short_description.trim() ?? "";

  return (
    <section
      aria-labelledby="hero-fallback-heading"
      className="relative isolate overflow-hidden bg-brand-dark text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.18),transparent_42%),linear-gradient(135deg,#1b4d3e_0%,#15392f_70%)]"
      />

      <Container className="relative z-10 flex min-h-[60svh] flex-col justify-center py-20 lg:py-28">
        <GoldRule />
        <h1
          id="hero-fallback-heading"
          className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-5xl lg:text-6xl"
        >
          {companyName}
        </h1>
        {tagline ? (
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/80 sm:text-xl">
            {tagline}
          </p>
        ) : null}
        {description ? (
          <p className="mt-5 max-w-2xl text-base leading-8 text-white/70">
            {description}
          </p>
        ) : null}
      </Container>
    </section>
  );
}

/**
 * Manual, image-led homepage hero. Receives API slides and the nullable site
 * profile; it never fetches and never invents headline, statistics, or CTA
 * content.
 */
export function HeroSlider({
  slides,
  siteProfile,
}: {
  slides: HeroSlide[];
  siteProfile: SiteProfile | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) {
    return <BrandFallback siteProfile={siteProfile} />;
  }

  const safeIndex = Math.min(activeIndex, slides.length - 1);
  const slide = slides[safeIndex];
  const hasImage = slide.image.trim().length > 0;
  const hasSubheading = slide.subheading.trim().length > 0;
  const hasCta =
    slide.button_label.trim().length > 0 &&
    slide.button_url.trim().length > 0;

  function goToPrevious() {
    setActiveIndex((current) => (current - 1 + slides.length) % slides.length);
  }

  function goToNext() {
    setActiveIndex((current) => (current + 1) % slides.length);
  }

  return (
    <section
      aria-label="Featured highlights"
      className="relative isolate overflow-hidden bg-brand-dark text-white lg:max-h-[860px]"
    >
      {hasImage ? (
        <Image
          src={slide.image}
          alt={slide.image_alt}
          fill
          sizes="100vw"
          preload={safeIndex === 0}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(201,162,39,0.18),transparent_45%),linear-gradient(135deg,#1b4d3e_0%,#15392f_70%)]"
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/55 to-brand-dark/10 sm:bg-gradient-to-r sm:from-brand-dark sm:via-brand-dark/70 sm:to-brand-dark/20"
      />

      <Container className="relative z-10 flex min-h-[70svh] flex-col justify-end gap-10 pb-10 pt-32 sm:pb-14 lg:min-h-[74svh] lg:pb-16 lg:pt-40">
        <div className="max-w-3xl">
          <GoldRule />
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-5xl lg:text-6xl">
            {slide.heading}
          </h1>

          {hasSubheading ? (
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/80 sm:text-lg">
              {slide.subheading}
            </p>
          ) : null}

          {hasCta ? (
            <Button
              href={slide.button_url}
              variant="gold"
              className="mt-8"
            >
              {slide.button_label}
            </Button>
          ) : null}
        </div>

        <p aria-live="polite" className="sr-only">
          Slide {safeIndex + 1} of {slides.length}: {slide.heading}
        </p>

        {slides.length > 1 ? (
          <SlideControls
            count={slides.length}
            activeIndex={safeIndex}
            onPrevious={goToPrevious}
            onNext={goToNext}
            onSelect={setActiveIndex}
          />
        ) : null}
      </Container>
    </section>
  );
}
