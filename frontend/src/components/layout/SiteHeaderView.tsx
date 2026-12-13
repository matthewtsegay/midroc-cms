import Link from "next/link";

import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { BrandLogo } from "@/components/shared/BrandLogo";
import { Container } from "@/components/ui/Container";
import { MobileMenu } from "./MobileMenu";
import { Navbar } from "./Navbar";
import { TopBar } from "./TopBar";
import { normalizeNavigationItems } from "./navigation-links";

function Brand({
  siteProfile,
  transparent,
}: {
  siteProfile: SiteProfile | null;
  transparent: boolean;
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
        variant={transparent ? "white" : "color"}
        className="h-12 w-40 transition-all duration-500 ease-in-out sm:h-16 sm:w-56"
      />
    </Link>
  );
}

export type SiteHeaderViewProps = {
  siteProfile: SiteProfile | null;
  items: NavigationItem[];
  navigationFailed?: boolean;
  /** Transparent overlay state used while the homepage hero is at the top. */
  transparent?: boolean;
  /** Notifies the shell so the header can lock to its solid state while the drawer is open. */
  onMobileOpenChange?: (open: boolean) => void;
  /** Server-resolved Django admin URL for the Staff Login utility link. */
  staffLoginHref?: string;
};

/** Server-rendered presentation used by the header and by markup tests. */
export function SiteHeaderView({
  siteProfile,
  items,
  navigationFailed = false,
  transparent = false,
  onMobileOpenChange,
  staffLoginHref,
}: SiteHeaderViewProps) {
  const navItems = normalizeNavigationItems(items);

  return (
    <div className="w-full transition-all duration-500 ease-in-out">
      <TopBar
        items={navItems}
        transparent={transparent}
        collapsed={false}
        staffLoginHref={staffLoginHref}
      />

      <div
        className={`w-full transition-all duration-500 ease-in-out ${
          transparent
            ? "border-b border-transparent bg-transparent shadow-none backdrop-blur-none"
            : "border-b border-neutral-200/60 bg-white/95 shadow-sm backdrop-blur-md"
        }`}
      >
        <Container
          className={`flex items-center justify-between gap-4 transition-all duration-500 ease-in-out sm:gap-6 ${
            transparent ? "py-4 sm:py-5" : "py-3 sm:py-3.5"
          }`}
        >
          <Brand siteProfile={siteProfile} transparent={transparent} />

          <div className="ml-auto flex min-w-0 items-center gap-3 xl:gap-8">
            <Navbar items={navItems} tone={transparent ? "light" : "dark"} />
            {navigationFailed ? (
              <p className={`hidden text-sm xl:block ${transparent ? "text-white/70" : "text-ink-muted"}`}>
                Navigation unavailable
              </p>
            ) : null}
            <MobileMenu items={navItems} transparent={transparent} onOpenChange={onMobileOpenChange} />
          </div>
        </Container>
      </div>
    </div>
  );
}
