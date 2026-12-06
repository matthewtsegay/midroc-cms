import Image from "next/image";
import Link from "next/link";

import { getHomePage } from "@/lib/api/home";
import { getMainNavigation } from "@/lib/api/navigation";
import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";
import { MobileMenu } from "./MobileMenu";
import { Navbar } from "./Navbar";
import { TopBar } from "./TopBar";

function Brand({
  siteProfile,
}: {
  siteProfile: SiteProfile | null;
}) {
  const companyName = siteProfile?.company_name.trim() || "Midroc";
  const logo = siteProfile?.logo?.trim();

  return (
    <Link
      href="/"
      aria-label={`${companyName} home`}
      className="flex shrink-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
    >
      {logo ? (
        <Image
          src={logo}
          alt={companyName}
          width={180}
          height={44}
          className="h-10 w-auto max-w-[180px] object-contain"
        />
      ) : (
        <span className="text-xl font-semibold tracking-tight text-brand-dark">
          {companyName}
        </span>
      )}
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
  return (
    <>
      <TopBar siteProfile={siteProfile} items={items} />

      <header className="sticky top-0 z-40 border-b border-line bg-surface-raised/95 backdrop-blur supports-[backdrop-filter]:bg-surface-raised/85">
        <Container className="flex h-16 items-center justify-between gap-4 lg:h-20">
          <Brand siteProfile={siteProfile} />

          <div className="flex items-center gap-2">
            <Navbar items={items} />
            {navigationFailed ? (
              <p className="text-xs text-ink-muted sm:text-sm">
                Navigation unavailable
              </p>
            ) : null}
            <MobileMenu items={items} />
          </div>
        </Container>
      </header>
    </>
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
    <header aria-hidden="true" className="relative z-40">
      <div className="h-9 bg-brand-dark" />
      <div className="border-b border-line bg-surface-raised">
        <Container className="flex h-16 items-center justify-between gap-4 lg:h-20">
          <div className="h-6 w-32 rounded bg-line" />
          <div className="hidden items-center gap-3 lg:flex">
            <div className="h-4 w-16 rounded bg-line" />
            <div className="h-4 w-20 rounded bg-line" />
            <div className="h-4 w-14 rounded bg-line" />
            <div className="h-4 w-18 rounded bg-line" />
          </div>
          <div className="h-11 w-11 rounded-md bg-line lg:hidden" />
        </Container>
      </div>
    </header>
  );
}
