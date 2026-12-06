import Link from "next/link";

import type { NavigationItem, SiteProfile } from "@/lib/api/types";

import { Container } from "@/components/ui/Container";
import { findNavigationItem, resolveNavigationTarget } from "./navigation-links";

const LINK_CLASSES =
  "ml-auto shrink-0 font-semibold text-white transition-colors hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark";

/**
 * Slim utility strip above the sticky main navigation.
 *
 * Only approved, API-backed content is shown: the real site tagline and the
 * Careers destination when the navigation API exposes exactly `/careers`.
 * Staff Login is intentionally absent until an approved URL exists.
 */
export function TopBar({
  siteProfile,
  items,
}: {
  siteProfile: SiteProfile | null;
  items: NavigationItem[];
}) {
  const tagline = siteProfile?.tagline.trim() ?? "";
  const careersItem = findNavigationItem(
    items,
    (item) =>
      item.href === "/careers" &&
      (item.link_type === "PAGE" || item.link_type === "INTERNAL"),
  );
  const careersTarget = careersItem
    ? resolveNavigationTarget(careersItem)
    : null;

  if (!tagline && !careersTarget) {
    return null;
  }

  return (
    <div className="bg-brand-dark text-white/75">
      <Container className="flex min-h-9 items-center gap-4 py-1.5 text-xs">
        {tagline ? (
          <p className="min-w-0 truncate">{tagline}</p>
        ) : (
          <span aria-hidden="true" />
        )}

        {careersItem && careersTarget ? (
          careersTarget.external ? (
            <a
              href={careersTarget.href}
              target={careersTarget.newTab ? "_blank" : undefined}
              rel={careersTarget.newTab ? "noopener noreferrer" : undefined}
              className={LINK_CLASSES}
            >
              {careersItem.title}
              {careersTarget.newTab ? (
                <span className="sr-only"> (opens in a new tab)</span>
              ) : null}
            </a>
          ) : (
            <Link href={careersTarget.href} className={LINK_CLASSES}>
              {careersItem.title}
            </Link>
          )
        ) : null}
      </Container>
    </div>
  );
}
