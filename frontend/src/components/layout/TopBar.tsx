import Link from "next/link";

import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";
import { findNavigationItem, resolveNavigationTarget } from "./navigation-links";
import { getDjangoAdminUrl } from "@/lib/api/env";

const UTILITY_LINK_CLASSES =
  "inline-flex min-h-9 shrink-0 items-center text-xs font-semibold uppercase tracking-[0.12em] text-white/85 transition-colors duration-200 hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark";

const STAFF_LOGIN_BUTTON_CLASSES =
  "inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-white bg-transparent border border-white/30 transition-colors duration-200 hover:bg-brand-gold hover:border-brand-gold hover:text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark";

function UtilityLink({
  href,
  external,
  newTab,
  children,
}: {
  href: string;
  external: boolean;
  newTab: boolean;
  children: string;
}) {
  if (external) {
    return (
      <a
        href={href}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener noreferrer" : undefined}
        className={UTILITY_LINK_CLASSES}
      >
        {children}
        {newTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </a>
    );
  }

  return (
    <Link href={href} className={UTILITY_LINK_CLASSES}>
      {children}
    </Link>
  );
}

/**
 * Slim utility strip above the sticky main navigation.
 * Green background matching footer. Tagline left, Staff Login and Careers right.
 * Staff Login is a styled button pointing to Django admin.
 */
export function TopBar({
  siteProfile,
  items,
}: {
  siteProfile: SiteProfile | null;
  items: NavigationItem[];
}) {
  const tagline = siteProfile?.tagline.trim() ?? "";
  const staffLoginItem = findNavigationItem(
    items,
    (item) => item.title.trim().toLowerCase() === "staff login",
  );
  const staffLoginTarget = staffLoginItem
    ? resolveNavigationTarget(staffLoginItem)
    : null;
  const careersItem = findNavigationItem(
    items,
    (item) =>
      item.title.trim().toLowerCase() === "careers" &&
      resolveNavigationTarget(item) !== null,
  );
  const careersTarget =
    (careersItem ? resolveNavigationTarget(careersItem) : null) ?? {
      href: "/careers",
      external: false,
      newTab: false,
    };

  // Get Django admin URL for Staff Login
  const djangoAdminUrl = getDjangoAdminUrl();

  return (
    <div className="w-full border-b border-white/10 bg-brand-dark text-white/80">
      <Container className="flex min-h-11 items-center justify-between gap-4 py-1.5">
        {tagline ? (
          <p className="min-w-0 truncate text-xs text-white/65">{tagline}</p>
        ) : (
          <span aria-hidden="true" />
        )}

        <nav
          aria-label="Utility"
          className="ml-auto flex shrink-0 items-center gap-4 sm:gap-6"
        >
          {staffLoginItem ? (
            <>
              <a
                href={staffLoginTarget?.href ?? djangoAdminUrl}
                target={staffLoginTarget?.newTab ? "_blank" : undefined}
                rel={staffLoginTarget?.newTab ? "noopener noreferrer" : undefined}
                className={STAFF_LOGIN_BUTTON_CLASSES}
                aria-label={staffLoginItem.title}
              >
                {staffLoginItem.title}
              </a>
              <span
                aria-hidden="true"
                className="h-4 w-px bg-white/20"
              />
            </>
          ) : (
            <>
              <a
                href={djangoAdminUrl}
                className={STAFF_LOGIN_BUTTON_CLASSES}
                aria-label="Staff Login"
              >
                Staff Login
              </a>
              <span
                aria-hidden="true"
                className="h-4 w-px bg-white/20"
              />
            </>
          )}
          <UtilityLink
            href={careersTarget.href}
            external={careersTarget.external}
            newTab={careersTarget.newTab}
          >
            Careers
          </UtilityLink>
        </nav>
      </Container>
    </div>
  );
}