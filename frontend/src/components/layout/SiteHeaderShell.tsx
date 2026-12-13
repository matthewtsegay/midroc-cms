"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { SiteHeaderView } from "./SiteHeaderView";

/**
 * Homepage keeps its original transparent-over-hero treatment and switches to
 * the solid header after this scroll distance.
 */
const HOME_SCROLL_THRESHOLD = 48;

/** Inner pages reveal their subtle divider after a small scroll. */
const INNER_SCROLL_THRESHOLD = 10;

/**
 * Fixed, route-aware header shell.
 *
 * Homepage: transparent overlay on the hero; solidifies after scrolling.
 * Inner pages: white, borderless navbar at the top, with a dark-green utility
 * strip above it; a subtle divider/shadow appears after 10px of scrolling.
 * The page offset is only reserved on inner pages because the homepage hero
 * intentionally sits underneath the fixed header.
 */
export function SiteHeaderShell({
  siteProfile,
  items,
  navigationFailed = false,
  staffLoginHref,
}: {
  siteProfile: SiteProfile | null;
  items: NavigationItem[];
  navigationFailed?: boolean;
  staffLoginHref?: string;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const threshold = isHome ? HOME_SCROLL_THRESHOLD : INNER_SCROLL_THRESHOLD;

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > threshold);
    };

    const handleScroll = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [isHome]);

  useEffect(() => {
    const node = headerRef.current;
    if (!node) return;

    const applyHeight = () => {
      const height = node.offsetHeight;
      if (height > 0) {
        document.documentElement.style.setProperty("--header-height", `${height}px`);
      }
    };

    applyHeight();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", applyHeight);
      return () => window.removeEventListener("resize", applyHeight);
    }

    const observer = new ResizeObserver(applyHeight);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const transparent = isHome && !scrolled && !mobileOpen;

  return (
    <>
      <div
        ref={headerRef}
        data-site-header=""
        className="fixed inset-x-0 top-0 z-50 w-full"
      >
        <SiteHeaderView
          siteProfile={siteProfile}
          items={items}
          navigationFailed={navigationFailed}
          staffLoginHref={staffLoginHref}
          transparent={transparent}
          scrolled={scrolled}
          isHome={isHome}
          onMobileOpenChange={setMobileOpen}
        />
      </div>

      {isHome ? null : (
        <div
          aria-hidden="true"
          data-header-spacer=""
          className="h-[var(--header-height)]"
        />
      )}
    </>
  );
}
