"use client";

import { useEffect, useRef, useState } from "react";

import { Container } from "@/components/ui/Container";

/**
 * Full-width slogan banner immediately below the hero.
 * Displays the exact company slogan with professional styling.
 * Text animates from left and right, meeting in the center.
 */
export function SloganBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3, rootMargin: "0px 0px -50px 0px" },
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Split slogan into two natural segments
  const firstSegment = "Our Success Emanates From Our Quality Work";
  const secondSegment = "and Services We Provide To Our Clients";

  return (
    <section
      ref={sectionRef}
      aria-label="Company slogan"
      className="w-full bg-brand-dark py-10 px-6"
    >
      <Container className="max-w-7xl mx-auto">
        <p className="text-center text-white font-bold text-lg sm:text-xl lg:text-2xl leading-snug tracking-tight">
          <span
            className={`inline-block ${isVisible ? "animate-slogan-left" : ""}`}
            style={{
              animationDuration: "800ms",
              animationTimingFunction: "ease-out",
              animationFillMode: "forwards",
              animationDelay: "0ms",
            } as React.CSSProperties}
          >
            {firstSegment}
          </span>
          <span className="inline-block" aria-hidden="true">&#8203;</span>
          <span
            className={`inline-block ${isVisible ? "animate-slogan-right" : ""}`}
            style={{
              animationDuration: "800ms",
              animationTimingFunction: "ease-out",
              animationFillMode: "forwards",
              animationDelay: "0ms",
            } as React.CSSProperties}
          >
            {secondSegment}
          </span>
        </p>
      </Container>
    </section>
  );
}