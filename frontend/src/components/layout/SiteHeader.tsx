import Link from "next/link";

import { getHomePage } from "@/lib/api/home";
import { getMainNavigation } from "@/lib/api/navigation";
import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { BrandLogo } from "@/components/shared/BrandLogo";
import { Container } from "@/components/ui/Container";
import { MobileMenu } from "./MobileMenu";
import { Navbar } from "./Navbar";
import { TopBar } from "./TopBar";
import { normalizeNavigationItems } from "./navigation-links";

function Brand({
  siteProfile,
}: {
  siteProfile: SiteProfile | null;
}) {
  const companyName = siteProfile?.company_name.trim() || "Midroc";

  return (
    <Link
      href="/"
      aria-label={`${companyName} home`}
      className="flex shrink-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4"
    >
      <BrandLogo
        alt={companyName}
        preload
        className="h-12 w-40 sm:h-[4rem] sm:w-56"
      />
    </Link>
  );
}

export type SiteHeaderViewProps = {
  siteProfile: SiteProfile | null;
  items: NavigationItem[];
  navigationFailed?: boolean;
};

/** Server-rendered presentation used by the header and by markup tests. */
export function SiteHeaderView({
  siteProfile,
  items,
  navigationFailed = false,
}: SiteHeaderViewProps) {
  const navItems = normalizeNavigationItems(items);

  return (
    <div className="w-full">
      <TopBar siteProfile={siteProfile} items={navItems} />

      <header className="sticky top-0 z-40 w-full border-b border-line/80 bg-white shadow-[0_8px_28px_rgba(21,57,47,0.08)]">
        <Container className="flex min-h-[4.5rem] items-center justify-between gap-4 py-2.5 sm:min-h-[5rem] sm:gap-6">
          <Brand siteProfile={siteProfile} />

          <div className="ml-auto flex min-w-0 items-center gap-3 xl:gap-8">
            <Navbar items={navItems} />
            {navigationFailed ? (
              <p className="hidden text-sm text-ink-muted xl:block">
                Navigation unavailable
              </p>
            ) : null}
            <MobileMenu items={navItems} />
          </div>
        </Container>
      </header>
    </div>
  );
}

/**
 * Async chrome shell. The homepage and navigation reads are request-memoized,
 * so this does not create extra API requests for the homepage or footer.
 */
export async function SiteHeader() {
  const [homeResult, navigationResult] = await Promise.allSettled([
    getHomePage(),
    getMainNavigation(),
  ]);

  return (
    <SiteHeaderView
      siteProfile={
        homeResult.status === "fulfilled"
          ? homeResult.value.site_profile
          : null
      }
      items={
        navigationResult.status === "fulfilled"
          ? navigationResult.value.items
          : []
      }
      navigationFailed={navigationResult.status === "rejected"}
    />
  );
}

/** Height-stable fallback used by the root layout Suspense boundary. */
export function SiteHeaderFallback() {
  return (
    <div aria-hidden="true" className="relative z-40 w-full">
      <div className="h-11 bg-brand-navy" />
      <div className="w-full border-b border-line bg-white shadow-sm">
        <Container className="flex min-h-[4.5rem] items-center justify-between gap-4 py-2.5 sm:min-h-[5rem] sm:gap-6">
          <div className="h-12 w-40 rounded-md bg-line sm:h-[4rem] sm:w-56" />
          <div className="hidden items-center gap-6 xl:flex">
            <div className="h-4 w-14 rounded bg-line" />
            <div className="h-4 w-20 rounded bg-line" />
            <div className="h-4 w-24 rounded bg-line" />
            <div className="h-4 w-28 rounded bg-line" />
            <div className="h-4 w-24 rounded bg-line" />
            <div className="h-4 w-20 rounded bg-line" />
          </div>
          <div className="h-11 w-11 rounded-md bg-line xl:hidden" />
        </Container>
      </div>
    </div>
  );
}