import Link from "next/link";

import type { NavigationItem } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";
import { getDjangoAdminUrl } from "@/lib/api/env";
import { findNavigationItem, resolveNavigationTarget } from "./navigation-links";

const UTILITY_LINK_BASE_CLASSES =
  "inline-flex min-h-8 shrink-0 items-center text-xs font-medium tracking-wide transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

function UtilityLink({
  href,
  external,
  newTab,
  transparent,
  children,
}: {
  href: string;
  external: boolean;
  newTab: boolean;
  transparent: boolean;
  children: string;
}) {
  const toneClasses = transparent
    ? "text-white/90 hover:text-[#F2C94C] focus-visible:ring-[#F2C94C] focus-visible:ring-offset-transparent"
    : "text-white/95 hover:text-[#F2C94C] focus-visible:ring-[#F2C94C] focus-visible:ring-offset-[#143D29]";
  const classes = `${UTILITY_LINK_BASE_CLASSES} ${toneClasses}`;

  if (external) {
    return (
      <a
        href={href}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener noreferrer" : undefined}
        className={classes}
      >
        {children}
        {newTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

/**
 * Slim utility strip above the fixed main navigation.
 * Transparent with white text over the homepage hero; solid dark forest green
 * once the header becomes solid or on inner pages.
 */
export function TopBar({
  items,
  transparent = false,
  collapsed = false,
  staffLoginHref,
}: {
  items: NavigationItem[];
  transparent?: boolean;
  /** Collapses the utility bar smoothly (used on homepage scroll). */
  collapsed?: boolean;
  /** Server-resolved Django admin URL; the env var is not available in the browser. */
  staffLoginHref?: string;
}) {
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

  // Get Django admin URL for Staff Login. `DJANGO_API_BASE_URL` is server-only,
  // so the resolved URL is passed down when this renders in a client tree.
  let resolvedAdminUrl = staffLoginHref;
  if (!resolvedAdminUrl) {
    try {
      resolvedAdminUrl = getDjangoAdminUrl();
    } catch {
      resolvedAdminUrl = undefined;
    }
  }
  const resolvedStaffLoginHref = staffLoginTarget?.href ?? resolvedAdminUrl;
  const staffLoginNewTab = staffLoginTarget?.newTab ?? false;

  const utilityToneClasses = transparent
    ? "text-white/90 hover:text-[#F2C94C] focus-visible:ring-[#F2C94C] focus-visible:ring-offset-transparent"
    : "text-white/95 hover:text-[#F2C94C] focus-visible:ring-[#F2C94C] focus-visible:ring-offset-[#143D29]";
  const dividerClasses = transparent ? "bg-white/20" : "bg-white/20";

  return (
    <div
      className={`w-full overflow-hidden border-b transition-all duration-500 ease-in-out ${
        collapsed ? "max-h-0 border-transparent py-0 opacity-0" : "max-h-10 opacity-100 py-2"
      } ${
        transparent
          ? "border-white/15 bg-transparent"
          : "border-[#0e2c1e] bg-[#143D29]"
      }`}
      aria-hidden={collapsed ? true : undefined}
    >
      <Container className="flex items-center justify-end gap-4">
        <nav aria-label="Utility" className="ml-auto flex shrink-0 items-center gap-4 sm:gap-6">
          {resolvedStaffLoginHref ? (
            <a
              href={resolvedStaffLoginHref}
              target={staffLoginNewTab ? "_blank" : undefined}
              rel={staffLoginNewTab ? "noopener noreferrer" : undefined}
              className={`${UTILITY_LINK_BASE_CLASSES} ${utilityToneClasses}`}
              aria-label={staffLoginItem?.title ?? "Staff Login"}
              tabIndex={collapsed ? -1 : undefined}
            >
              {staffLoginItem?.title ?? "Staff Login"}
              {staffLoginNewTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
            </a>
          ) : null}
          {resolvedStaffLoginHref ? (
            <span aria-hidden="true" className={`h-4 w-px transition-colors duration-500 ${dividerClasses}`} />
          ) : null}
          <UtilityLink
            href={careersTarget.href}
            external={careersTarget.external}
            newTab={careersTarget.newTab}
            transparent={transparent}
          >
            Careers
          </UtilityLink>
        </nav>
      </Container>
    </div>
  );
}