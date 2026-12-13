"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { SiteHeaderView } from "./SiteHeaderView";

const HOME_SCROLL_THRESHOLD = 48;

/**
 * Fixed, scroll-aware header shell.
 * Homepage overlays a transparent header on the hero and solidifies smoothly
 * once the user scrolls past the threshold. Other routes render solid immediately.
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

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > HOME_SCROLL_THRESHOLD);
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
  }, []);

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
      <div ref={headerRef} className="fixed inset-x-0 top-0 z-50 w-full transition-all duration-500 ease-in-out">
        <SiteHeaderView
          siteProfile={siteProfile}
          items={items}
          navigationFailed={navigationFailed}
          transparent={transparent}
          onMobileOpenChange={setMobileOpen}
          staffLoginHref={staffLoginHref}
        />
      </div>

      {isHome ? null : <div aria-hidden="true" className="h-[var(--header-height)]" />}
    </>
  );
}
