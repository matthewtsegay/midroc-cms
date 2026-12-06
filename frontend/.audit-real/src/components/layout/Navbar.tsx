import Link from "next/link";

import type { NavigationItem } from "@/lib/api/types";

import { resolveNavigationTarget } from "./navigation-links";

const TOP_LEVEL_LINK_CLASSES =
  "flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-brand-dark transition-colors hover:bg-brand-primary-soft hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2";

const TOP_LEVEL_LABEL_CLASSES =
  "flex min-h-11 items-center px-3 py-2 text-sm font-medium text-ink-muted";

const TOP_LEVEL_SUMMARY_CLASSES =
  "flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-brand-dark transition-colors hover:bg-brand-primary-soft hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden";

const NESTED_LINK_CLASSES =
  "flex min-h-10 items-center rounded-md px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-brand-primary-soft hover:text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2";

const NESTED_LABEL_CLASSES =
  "flex min-h-10 items-center px-3 py-2 text-sm text-ink-muted";

const NESTED_SUMMARY_CLASSES =
  "flex min-h-10 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-brand-primary-soft hover:text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden";

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
    >
      <path
        d="m6 8 4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DesktopNavList({
  items,
  level,
}: {
  items: NavigationItem[];
  level: number;
}) {
  return (
    <ul
      role="list"
      className={
        level === 0 ? "flex items-center gap-1" : "space-y-0.5"
      }
    >
      {items.map((item, index) => (
        <DesktopNavItem
          key={`${item.display_order}-${index}`}
          item={item}
          level={level}
        />
      ))}
    </ul>
  );
}

function DesktopNavItem({
  item,
  level,
}: {
  item: NavigationItem;
  level: number;
}) {
  const isTopLevel = level === 0;

  if (item.children.length > 0) {
    return (
      <li className={isTopLevel ? "relative" : undefined}>
        <details className="group">
          <summary
            className={
              isTopLevel
                ? TOP_LEVEL_SUMMARY_CLASSES
                : NESTED_SUMMARY_CLASSES
            }
          >
            <span>{item.title}</span>
            <Chevron />
          </summary>
          <div
            className={
              isTopLevel
                ? "absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-line bg-surface-raised p-2 shadow-xl"
                : "mt-1 border-l border-line pl-2"
            }
          >
            <DesktopNavList items={item.children} level={level + 1} />
          </div>
        </details>
      </li>
    );
  }

  const target = resolveNavigationTarget(item);

  if (!target) {
    return (
      <li>
        <span className={isTopLevel ? TOP_LEVEL_LABEL_CLASSES : NESTED_LABEL_CLASSES}>
          {item.title}
        </span>
      </li>
    );
  }

  const linkClasses = isTopLevel
    ? TOP_LEVEL_LINK_CLASSES
    : NESTED_LINK_CLASSES;

  if (target.external) {
    return (
      <li>
        <a
          href={target.href}
          target={target.newTab ? "_blank" : undefined}
          rel={target.newTab ? "noopener noreferrer" : undefined}
          className={linkClasses}
        >
          {item.title}
          {target.newTab ? (
            <span className="sr-only"> (opens in a new tab)</span>
          ) : null}
        </a>
      </li>
    );
  }

  return (
    <li>
      <Link href={target.href} className={linkClasses}>
        {item.title}
      </Link>
    </li>
  );
}

/**
 * Desktop navigation. Nested menus use native `<details>`/`<summary>` so
 * keyboard operation and focus behavior stay browser-native; this component
 * remains a Server Component.
 */
export function Navbar({ items }: { items: NavigationItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <DesktopNavList items={items} level={0} />
    </nav>
  );
}
