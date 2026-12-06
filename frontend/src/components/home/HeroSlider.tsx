"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import type { HeroSlide, SiteProfile } from "@/lib/api/types";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

function GoldRule() {
  return (
    <span
      aria-hidden="true"
      className="block h-1 w-20 rounded-full bg-brand-gold"
    />
  );
}

function getSafeCtaHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) {
    return href;
  }

  try {
    const url = new URL(href);
    return url.hostname && ["http:", "https:"].includes(url.protocol)
      ? href
      : null;
  } catch {
    return null;
  }
}

function ArrowIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
    >
      <path
        d={direction === "prev" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex items-center justify-between px-4 sm:inset-y-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onPrevious}
          aria-label="Previous slide"
          className="pointer-events-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-brand-dark/35 text-white backdrop-blur-sm transition-colors duration-200 hover:border-brand-gold/70 hover:bg-brand-dark/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark motion-reduce:transition-none sm:h-11 sm:w-11 lg:h-12 lg:w-12"
        >
          <ArrowIcon direction="prev" />
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next slide"
          className="pointer-events-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-brand-dark/35 text-white backdrop-blur-sm transition-colors duration-200 hover:border-brand-gold/70 hover:bg-brand-dark/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark motion-reduce:transition-none sm:h-11 sm:w-11 lg:h-12 lg:w-12"
        >
          <ArrowIcon direction="next" />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-20 sm:bottom-7">
        <Container>
          <div
            role="group"
            aria-label="Select a slide"
            className="flex max-w-full items-center justify-center gap-1 overflow-x-auto sm:justify-start"
          >
            {Array.from({ length: count }, (_, index) => {
              const isActive = index === activeIndex;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none ${
                      isActive
                        ? "w-10 bg-brand-gold"
                        : "w-4 bg-white/45 hover:bg-white/80"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </Container>
      </div>
    </>
  );
}

function BrandFallback({ siteProfile }: { siteProfile: SiteProfile | null }) {
  if (!siteProfile) {
    return null;
  }

  const companyName = siteProfile.company_name.trim();
  const tagline = siteProfile.tagline.trim();
  const description = siteProfile.short_description.trim();
  const heading = companyName || tagline;

  if (!heading && !description) {
    return null;
  }

  return (
    <section
      aria-label={heading ? undefined : "Featured highlights"}
      aria-labelledby={heading ? "hero-fallback-heading" : undefined}
      className="relative isolate w-full overflow-hidden bg-brand-dark text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.20),transparent_42%),linear-gradient(135deg,#1b4d3e_0%,#15392f_72%)]"
      />

      <Container className="relative z-10 flex min-h-[calc(100svh-var(--header-height))] flex-col justify-center py-20 sm:py-24 lg:min-h-[calc(100svh-var(--header-height))] lg:py-28">
        <div className="max-w-3xl lg:max-w-4xl">
          <GoldRule />
          {heading ? (
            <h1
              id="hero-fallback-heading"
              className="mt-6 max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              {heading}
            </h1>
          ) : null}
          {tagline && tagline !== heading ? (
            <p className="mt-5 max-w-2xl text-lg leading-8 text-brand-gold sm:text-xl">
              {tagline}
            </p>
          ) : null}
          {description ? (
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/80 sm:text-lg">
              {description}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/**
 * Full-screen, image-led homepage hero with autoplay and text animations.
 * Fills the remaining viewport height beneath the header.
 * Uses real Django homepage API data. No invented content.
 */
export function HeroSlider({
  slides,
  siteProfile,
}: {
  slides: HeroSlide[];
  siteProfile: SiteProfile | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const autoplayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Autoplay logic - 6 seconds interval
  const startAutoplay = useCallback(() => {
    if (slides.length <= 1) return;
    if (autoplayRef.current) return;

    autoplayRef.current = setInterval(() => {
      if (!isPaused) {
        setActiveIndex((current) => (current + 1) % slides.length);
      }
    }, 6000);
  }, [slides.length, isPaused]);

  const stopAutoplay = useCallback(() => {
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
  }, []);

  useEffect(() => {
    startAutoplay();
    return stopAutoplay;
  }, [startAutoplay, stopAutoplay]);

  // Pause autoplay on hover, focus, and when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPaused(document.hidden);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  function goToPrevious() {
    stopAutoplay();
    setActiveIndex((current) => (current - 1 + slides.length) % slides.length);
    startAutoplay();
  }

  function goToNext() {
    stopAutoplay();
    setActiveIndex((current) => (current + 1) % slides.length);
    startAutoplay();
  }

  function goToSlide(index: number) {
    stopAutoplay();
    setActiveIndex(index);
    startAutoplay();
  }

  const handleMouseEnter = () => setIsPaused(true);
  const handleMouseLeave = () => setIsPaused(false);
  const handleFocus = () => setIsPaused(true);
  const handleBlur = () => setIsPaused(false);

  if (slides.length === 0) {
    return <BrandFallback siteProfile={siteProfile} />;
  }

  const safeIndex = Math.min(activeIndex, slides.length - 1);
  const slide = slides[safeIndex];
  const imageUrl = slide.image.trim();
  const hasImage = imageUrl.length > 0 && failedImageUrl !== imageUrl;
  const hasSubheading = slide.subheading.trim().length > 0;
  const ctaLabel = slide.button_label.trim();
  const ctaHref = getSafeCtaHref(slide.button_url);

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="relative isolate w-full overflow-hidden bg-brand-dark text-white"
    >
      {hasImage ? (
        <Image
          src={imageUrl}
          alt={slide.image_alt}
          fill
          sizes="100vw"
          preload={safeIndex === 0}
          className="object-cover object-center transition-opacity duration-700 ease-in-out"
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(201,162,39,0.20),transparent_45%),linear-gradient(135deg,#1b4d3e_0%,#15392f_70%)]"
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-brand-dark/95 via-brand-dark/60 to-brand-dark/15 sm:bg-gradient-to-r sm:from-brand-dark/95 sm:via-brand-dark/65 sm:to-brand-dark/15"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-brand-dark/85 via-brand-dark/30 to-transparent"
      />

      <Container className="relative z-10 flex min-h-[calc(100svh-var(--header-height))] flex-col justify-center py-20 lg:min-h-[calc(100svh-var(--header-height))] lg:py-24">
        <div
          role="group"
          aria-roledescription="slide"
          aria-label={`Slide ${safeIndex + 1} of ${slides.length}`}
          className="max-w-3xl lg:max-w-4xl"
        >
          {/* Text content with CSS keyframe animations that persist using forwards fill mode */}
          <div
            key={activeIndex}
            className="animate-slide-in-forwards"
            style={{
              animationDuration: "700ms",
              animationTimingFunction: "ease-out",
              animationFillMode: "forwards",
            } as React.CSSProperties}
          >
            <GoldRule />
            <h1 className="mt-6 max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-5xl lg:text-6xl xl:text-7xl">
              {slide.heading}
            </h1>

            {hasSubheading ? (
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/85 sm:text-lg sm:leading-8 lg:text-xl lg:leading-9 animate-fade-slide-up" style={{
                animationDuration: "700ms",
                animationTimingFunction: "ease-out",
                animationDelay: "100ms",
                animationFillMode: "forwards",
              } as React.CSSProperties}>
                {slide.subheading}
              </p>
            ) : null}

            {ctaHref && ctaLabel ? (
              <Button
                href={ctaHref}
                variant="gold"
                className="group mt-9 min-w-40 animate-fade-slide-up"
                style={{
                  animationDuration: "700ms",
                  animationTimingFunction: "ease-out",
                  animationDelay: "200ms",
                  animationFillMode: "forwards",
                } as React.CSSProperties}
              >
                {ctaLabel}
                <ArrowIcon direction="next" />
              </Button>
            ) : null}
          </div>
        </div>

        <p aria-live="polite" aria-atomic="true" className="sr-only">
          Slide {safeIndex + 1} of {slides.length}: {slide.heading}
        </p>
      </Container>

      {slides.length > 1 ? (
        <SlideControls
          count={slides.length}
          activeIndex={safeIndex}
          onPrevious={goToPrevious}
          onNext={goToNext}
          onSelect={goToSlide}
        />
      ) : null}
    </section>
  );
}