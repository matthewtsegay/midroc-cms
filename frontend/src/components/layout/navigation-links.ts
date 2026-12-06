import type { NavigationItem } from "@/lib/api/types";

export type NavigationTarget = {
  /** The exact backend-provided href. Never rewritten or synthesized. */
  href: string;
  external: boolean;
  newTab: boolean;
};

const HTTP_URL_PATTERN = /^https?:\/\//i;

/**
 * Resolve a navigation item to a safe destination without changing its href.
 *
 * `NONE` items and items without a usable destination stay non-clickable.
 * `EXTERNAL` items are linked only for http(s) URLs; other protocols are
 * rendered as text instead of an unsafe link.
 */
export function resolveNavigationTarget(
  item: NavigationItem,
): NavigationTarget | null {
  if (item.link_type === "NONE" || item.href === null) {
    return null;
  }

  const href = item.href.trim();
  if (!href) {
    return null;
  }

  const isHttpUrl = HTTP_URL_PATTERN.test(href);

  if (item.link_type === "EXTERNAL") {
    if (!isHttpUrl) {
      return null;
    }

    return { href: item.href, external: true, newTab: item.open_new_tab };
  }

  const isInternalDestination = href.startsWith("/") || href.startsWith("#");
  if (!isInternalDestination && !isHttpUrl) {
    return null;
  }

  return { href: item.href, external: isHttpUrl, newTab: false };
}

export function hasNavigationTarget(item: NavigationItem): boolean {
  return resolveNavigationTarget(item) !== null;
}

type NavigationItemLike = NavigationItem & { is_active?: boolean };

/**
 * Normalize API navigation for rendering:
 * - keeps configured display order
 * - removes inactive items when the API includes an `is_active` flag
 * - limits nesting to three levels (top level + two dropdown levels)
 */
export function normalizeNavigationItems(
  items: NavigationItem[],
  maxDepth = 3,
  depth = 1,
): NavigationItem[] {
  return [...items]
    .filter((item) => (item as NavigationItemLike).is_active !== false)
    .sort((a, b) => a.display_order - b.display_order)
    .map((item) => ({
      ...item,
      children:
        depth < maxDepth
          ? normalizeNavigationItems(item.children, maxDepth, depth + 1)
          : [],
    }));
}

/** Depth-first lookup used for utility links such as Careers. */
export function findNavigationItem(
  items: NavigationItem[],
  predicate: (item: NavigationItem) => boolean,
): NavigationItem | null {
  for (const item of items) {
    if (predicate(item)) {
      return item;
    }

    const nested = findNavigationItem(item.children, predicate);
    if (nested) {
      return nested;
    }
  }

  return null;
}
