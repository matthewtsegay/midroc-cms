"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ScrollRevealListProps = {
  children: ReactNode;
  className?: string;
  role?: string;
  id?: string;
  staggerMs?: number;
  y?: number;
  durationMs?: number;
  threshold?: number;
  rootMargin?: string;
};

/**
 * Reveals direct child elements when the list enters the viewport.
 * Children should render with `data-revealed="true"` and the reveal transition
 * classes/styles so content stays visible before hydration and when JS/motion
 * is unavailable.
 */
export function ScrollRevealList({
  children,
  className,
  role,
  id,
  staggerMs = 120,
  y = 45,
  durationMs = 600,
  threshold = 0.15,
  rootMargin = "0px 0px -40px 0px",
}: ScrollRevealListProps) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;

    const items = Array.from(list.children) as HTMLElement[];
    if (items.length === 0) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      for (const item of items) {
        item.dataset.revealed = "true";
      }
      return;
    }

    for (const item of items) {
      item.dataset.revealed = "false";
    }

    const timeouts: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          items.forEach((item, index) => {
            const timeoutId = window.setTimeout(() => {
              item.dataset.revealed = "true";
            }, index * staggerMs);
            timeouts.push(timeoutId);
          });
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(list);
    return () => {
      observer.disconnect();
      for (const timeoutId of timeouts) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [staggerMs, threshold, rootMargin]);

  return (
    <ul
      ref={ref}
      id={id}
      role={role}
      className={className}
      style={{
        ["--reveal-y" as string]: `${y}px`,
        ["--reveal-duration" as string]: `${durationMs}ms`,
      }}
    >
      {children}
    </ul>
  );
}


