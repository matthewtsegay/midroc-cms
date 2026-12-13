"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import type { HeroSlide, SiteProfile } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";

function getSafeCtaHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) {
    return href;
  }

  try {
    const url = new URL(href);
    return url.hostname && ["http:", "https:"].includes(url.protocol) ? href : null;
  } catch {
    return null;
  }
}

function ArrowIcon({ direction, className = "h-5 w-5" }: { direction: "prev" | "next"; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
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

const PRIMARY_CTA_CLASSES =
  "group inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0F172A] shadow-[0_12px_32px_rgba(0,0,0,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EAB308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const SECONDARY_CTA_CLASSES =
  "group inline-flex items-center gap-2 rounded-full border border-[rgba(234,179,8,0.6)] bg-transparent px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#EAB308] hover:bg-[#EAB308]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB308] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none motion-reduce:hover:translate-y-0";

function HeroAction({
  href,
  variant,
  children,
}: {
  href: string;
  variant: "primary" | "secondary";
  children: ReactNode;
}) {
  const classes = variant === "primary" ? PRIMARY_CTA_CLASSES : SECONDARY_CTA_CLASSES;
  const isExternal = /^https?:\/\//i.test(href);

  if (isExternal) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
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
      className="relative isolate flex min-h-screen h-screen w-full flex-col overflow-hidden bg-brand-dark text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.20),transparent_42%),linear-gradient(135deg,#1b4d3e_0%,#15392f_72%)]"
      />

      <Container className="relative z-10 flex h-full flex-col justify-center pb-28 pt-28 sm:pt-32">
        <div className="max-w-2xl lg:max-w-3xl">
          <span aria-hidden="true" className="mb-6 block h-1 w-16 rounded-full bg-brand-gold" />
          {heading ? (
            <h1
              id="hero-fallback-heading"
              className="max-w-2xl text-balance text-4xl font-bold leading-[1.1] tracking-[-0.025em] sm:text-5xl lg:text-[58px]"
            >
              {heading}
            </h1>
          ) : null}
          {tagline && tagline !== heading ? (
            <p className="mt-5 max-w-[54ch] text-sm text-brand-gold sm:text-base">{tagline}</p>
          ) : null}
          {description ? (
            <p className="mt-6 max-w-[54ch] text-sm leading-relaxed text-white/85 sm:text-base lg:text-[17px]">
              {description}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/**
 * Full-bleed, image-led homepage hero.
 * The fixed header overlays the top of this section. Hero copy auto-fades
 * after 4.5s so the image and navigation remain unobstructed.
 */
function FadingHeroCopy({
  revealKey,
  children,
}: {
  revealKey: number;
  children: ReactNode;
}) {
  const [visible, setVisible] = useState(true);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 4500);
    return () => clearTimeout(timer);
  }, [revealKey, nonce]);

  return (
    <div
      className={`transition-all duration-1000 ease-out ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      }`}
      onMouseEnter={() => {
        setVisible(true);
        setNonce((n) => n + 1);
      }}
      onFocusCapture={() => {
        setVisible(true);
        setNonce((n) => n + 1);
      }}
    >
      {children}
    </div>
  );
}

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
  const heroRef = useRef<HTMLElement>(null);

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

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPaused(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const handleEnter = () => setIsPaused(true);
    const handleLeave = () => setIsPaused(false);

    hero.addEventListener("mouseenter", handleEnter);
    hero.addEventListener("mouseleave", handleLeave);
    hero.addEventListener("focusin", handleEnter);
    hero.addEventListener("focusout", handleLeave);

    return () => {
      hero.removeEventListener("mouseenter", handleEnter);
      hero.removeEventListener("mouseleave", handleLeave);
      hero.removeEventListener("focusin", handleEnter);
      hero.removeEventListener("focusout", handleLeave);
    };
  }, []);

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
  const videoUrl = (slide as unknown as { video?: string }).video?.trim();
  const useVideo = Boolean(videoUrl && videoUrl.length > 0);
  const eyebrowText =
    siteProfile?.tagline.trim() ||
    siteProfile?.company_name.trim() ||
    "Midroc Investment Group";

  return (
    <section
      ref={heroRef}
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative isolate flex min-h-screen h-screen w-full flex-col overflow-hidden bg-brand-dark text-white"
    >
      {/* Background media: video or image */}
      {hasImage && useVideo && videoUrl ? (
        <video
          key={slide.id}
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
          className="hero-ken-burns h-full w-full object-cover object-center"
          onError={() => setFailedImageUrl(videoUrl || "")}
        />
      ) : hasImage ? (
        <Image
          key={slide.id}
          src={imageUrl}
          alt={slide.image_alt}
          fill
          sizes="100vw"
          preload={safeIndex === 0}
          className="hero-ken-burns object-cover object-center"
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(201,162,39,0.20),transparent_45%),linear-gradient(135deg,#1b4d3e_0%,#15392f_70%)]"
        />
      )}

      {/* Full-height left-to-right scrim keeps the hero copy crisp without a card. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(10,18,30,0.85)_0%,rgba(10,18,30,0.55)_50%,rgba(10,18,30,0.25)_100%)]"
      />

      <Container className="relative z-10 flex h-full flex-col justify-end pb-16 pt-36 sm:pb-20 sm:pt-44 lg:pb-24 lg:pt-52">
        <div key={safeIndex} className="mt-auto min-w-0 pl-3 sm:pl-5 lg:pl-7">
          <FadingHeroCopy revealKey={safeIndex}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37] sm:text-[13px]">
              {eyebrowText}
            </p>

            <div className="overflow-hidden">
              <h1
                className="hero-slide-up max-w-[18ch] text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.02em] text-white"
                style={{ animationDelay: "80ms" }}
              >
                {slide.heading}
              </h1>
            </div>

            {hasSubheading ? (
              <p
                className="hero-fade-up mt-5 max-w-[52ch] text-[16px] leading-[1.65] text-[rgba(255,255,255,0.82)] sm:text-[17px]"
                style={{ animationDelay: "220ms" }}
              >
                {slide.subheading}
              </p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {ctaHref && ctaLabel ? (
                <div className="hero-fade-up" style={{ animationDelay: "340ms" }}>
                  <HeroAction href={ctaHref} variant="primary">
                    {ctaLabel}
                    <ArrowIcon
                      direction="next"
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                    />
                  </HeroAction>
                </div>
              ) : null}

              <div className="hero-fade-up" style={{ animationDelay: "420ms" }}>
                <HeroAction href="/pages/about-us" variant="secondary">
                  Explore Midroc
                  <ArrowIcon
                    direction="next"
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </HeroAction>
              </div>
            </div>
          </FadingHeroCopy>
        </div>

        <p aria-live="polite" aria-atomic="true" className="sr-only">
          Slide {safeIndex + 1} of {slides.length}: {slide.heading}
        </p>
      </Container>
    </section>
  );
}
