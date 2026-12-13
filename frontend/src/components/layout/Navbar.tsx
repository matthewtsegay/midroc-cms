"use client";

import Link from "next/link";
import { useState, useRef, type ReactNode } from "react";

import type { NavigationItem } from "@/lib/api/types";

import { normalizeNavigationItems, resolveNavigationTarget } from "./navigation-links";

export type NavbarTone = "dark" | "light";

const TOP_LEVEL_LINK_BASE_CLASSES =
  "relative inline-flex min-h-12 items-center whitespace-nowrap px-3 text-sm font-medium tracking-[0.05em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 after:absolute after:bottom-3 after:left-3 after:right-3 after:h-[2px] after:bg-brand-gold after:origin-center after:scale-x-0 after:transition-transform after:duration-200 after:ease-out after:content-[''] hover:after:scale-x-100";

const TOP_LEVEL_LABEL_BASE_CLASSES =
  "inline-flex min-h-12 items-center whitespace-nowrap px-3 text-sm font-medium tracking-[0.05em]";

const TOP_LEVEL_BUTTON_BASE_CLASSES =
  "group relative inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap px-3 text-sm font-medium tracking-[0.05em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 after:absolute after:bottom-3 after:left-3 after:right-3 after:h-[2px] after:bg-brand-gold after:origin-center after:scale-x-0 after:transition-transform after:duration-200 after:ease-out after:content-[''] group-hover:after:scale-x-100";

const TOP_LEVEL_TONE_CLASSES: Record<NavbarTone, string> = {
  dark: "text-neutral-900 hover:text-[#143D29]",
  light: "text-white/90 hover:text-white",
};

const TOP_LEVEL_LABEL_TONE_CLASSES: Record<NavbarTone, string> = {
  dark: "text-ink-muted",
  light: "text-white/60",
};

function topLevelLinkClasses(tone: NavbarTone): string {
  return `${TOP_LEVEL_LINK_BASE_CLASSES} ${TOP_LEVEL_TONE_CLASSES[tone]}`;
}

function topLevelButtonClasses(tone: NavbarTone): string {
  return `${TOP_LEVEL_BUTTON_BASE_CLASSES} ${TOP_LEVEL_TONE_CLASSES[tone]}`;
}


const TOP_LEVEL_PANEL_CLASSES =
  "absolute left-0 top-full z-50 mt-1";

const TOP_LEVEL_PANEL_CARD_CLASSES =
  "min-w-[240px] max-w-[280px] overflow-hidden rounded-none border border-line/80 bg-white shadow-[0_18px_45px_rgba(21,57,47,0.16)] ring-1 ring-black/[0.02]";

const NESTED_LINK_CLASSES =
  "flex min-h-10 w-full items-center rounded-none px-4 py-2.5 pr-10 text-sm font-medium text-ink transition-colors duration-150 hover:bg-brand-forest hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2";

const NESTED_LABEL_CLASSES =
  "flex min-h-10 w-full items-center px-4 py-2.5 pr-10 text-sm font-medium text-ink-muted";

const NESTED_BUTTON_CLASSES =
  "group flex min-h-10 w-full cursor-pointer list-none items-center justify-between gap-2 break-words rounded-none px-4 py-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-brand-forest hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2";

const NESTED_PANEL_CLASSES = "mt-0.5 ml-2 border-l border-line/80 pl-2";

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180"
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

function ExternalLink({
  href,
  newTab,
  className,
  children,
  onClick,
}: {
  href: string;
  newTab: boolean;
  className: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={className}
      onClick={onClick}
    >
      {children}
      {newTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}

interface NavItemProps {
  item: NavigationItem;
  level: number;
  tone: NavbarTone;
  onNavigate: () => void;
  parentIsOpen?: boolean;
}

function DesktopNavItem({
  item,
  level,
  tone,
  onNavigate,
  parentIsOpen = false,
}: NavItemProps) {
  const isTopLevel = level === 0;
  const target = resolveNavigationTarget(item);
  const hasChildren = item.children.length > 0;
  const [isOpen, setIsOpen] = useState(false);
  const itemRef = useRef<HTMLLIElement>(null);

  // Close dropdown when clicking a link
  const handleLinkClick = () => {
    if (hasChildren) {
      setIsOpen(false);
    }
    onNavigate();
  };

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      const focusable = itemRef.current?.querySelector("button, a");
      if (focusable instanceof HTMLElement) {
        focusable.focus();
      }
    }
  };

  // Handle hover for top-level items
  const handleMouseEnter = () => {
    if (isTopLevel) {
      setIsOpen(true);
    }
  };

  const handleMouseLeave = () => {
    if (isTopLevel) {
      setIsOpen(false);
    }
  };

  // For nested items, use hover on the parent li
  const handleNestedMouseEnter = () => {
    if (!isTopLevel) {
      setIsOpen(true);
    }
  };

  const handleNestedMouseLeave = () => {
    if (!isTopLevel) {
      setIsOpen(false);
    }
  };

  const shouldRender = parentIsOpen || isTopLevel;

  if (!shouldRender && !isOpen) {
    return null;
  }

  if (hasChildren) {
    if (isTopLevel) {
      return (
        <li
          ref={itemRef}
          className="relative"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onKeyDown={handleKeyDown}
        >
          <div className="flex items-center gap-0.5">
            {target ? (
              target.external ? (
                <ExternalLink
                  href={target.href}
                  newTab={target.newTab}
                  className={topLevelLinkClasses(tone)}
                  onClick={handleLinkClick}
                >
                  {item.title}
                </ExternalLink>
              ) : (
                <Link
                  href={target.href}
                  className={topLevelLinkClasses(tone)}
                  onClick={handleLinkClick}
                >
                  {item.title}
                </Link>
              )
            ) : (
              <button
                type="button"
                className={topLevelButtonClasses(tone)}
                aria-haspopup="true"
                aria-expanded={isOpen}
              >
                {item.title}
                <Chevron />
              </button>
            )}

            {isOpen && (
              <div
                className={TOP_LEVEL_PANEL_CLASSES}
                role="menu"
                onMouseEnter={() => setIsOpen(true)}
                onMouseLeave={() => setIsOpen(false)}
              >
                <div className={TOP_LEVEL_PANEL_CARD_CLASSES}>
                  <DesktopNavList
                    items={item.children}
                    level={level + 1}
                    tone={tone}
                    onNavigate={onNavigate}
                    parentIsOpen={isOpen}
                  />
                </div>
              </div>
            )}
          </div>
        </li>
      );
    }

    // Nested items
    return (
      <li
        ref={itemRef}
        className="relative"
        onMouseEnter={handleNestedMouseEnter}
        onMouseLeave={handleNestedMouseLeave}
        onKeyDown={handleKeyDown}
      >
        <div className="relative">
          {target ? (
            target.external ? (
              <ExternalLink
                href={target.href}
                newTab={target.newTab}
                className={NESTED_LINK_CLASSES}
                onClick={handleLinkClick}
              >
                {item.title}
              </ExternalLink>
            ) : (
              <Link
                href={target.href}
                className={NESTED_LINK_CLASSES}
                onClick={handleLinkClick}
              >
                {item.title}
              </Link>
            )
          ) : (
            <span className={NESTED_LABEL_CLASSES}>{item.title}</span>
          )}

          <button
            type="button"
            className={NESTED_BUTTON_CLASSES}
            aria-haspopup="true"
            aria-expanded={isOpen}
            onClick={(e) => {
              e.preventDefault();
              setIsOpen(!isOpen);
            }}
          >
            {target ? (
              <span className="sr-only">Toggle {item.title} submenu</span>
            ) : (
              <span>{item.title}</span>
            )}
            <Chevron />
          </button>

          {isOpen && (
            <div
              className={NESTED_PANEL_CLASSES}
              role="menu"
              onMouseEnter={() => setIsOpen(true)}
              onMouseLeave={() => setIsOpen(false)}
            >
              <DesktopNavList
                items={item.children}
                level={level + 1}
                tone={tone}
                onNavigate={onNavigate}
                parentIsOpen={isOpen}
              />
            </div>
          )}
        </div>
      </li>
    );
  }

  if (!target) {
    return (
      <li>
        <span className={isTopLevel ? `${TOP_LEVEL_LABEL_BASE_CLASSES} ${TOP_LEVEL_LABEL_TONE_CLASSES[tone]}` : NESTED_LABEL_CLASSES}>
          {item.title}
        </span>
      </li>
    );
  }

  const linkClasses = isTopLevel ? topLevelLinkClasses(tone) : NESTED_LINK_CLASSES;

  return (
    <li>
      {target.external ? (
        <ExternalLink
          href={target.href}
          newTab={target.newTab}
          className={linkClasses}
          onClick={handleLinkClick}
        >
          {item.title}
        </ExternalLink>
      ) : (
        <Link href={target.href} className={linkClasses} onClick={handleLinkClick}>
          {item.title}
        </Link>
      )}
    </li>
  );
}

function DesktopNavList({
  items,
  level,
  tone,
  onNavigate,
  parentIsOpen = true,
}: {
  items: NavigationItem[];
  level: number;
  tone: NavbarTone;
  onNavigate: () => void;
  parentIsOpen?: boolean;
}) {
  return (
    <ul
      role="list"
      className={level === 0 ? "flex items-center gap-1 xl:gap-3" : "space-y-0.5 py-0.5"}
    >
      {items.map((item, index) => (
        <DesktopNavItem
          key={`${item.title}-${item.display_order}-${index}`}
          item={item}
          level={level}
          tone={tone}
          onNavigate={onNavigate}
          parentIsOpen={parentIsOpen}
        />
      ))}
    </ul>
  );
}

/**
 * Desktop navigation with hover-based dropdowns.
 * Uses client-side state for hover/focus management.
 */
export function Navbar({
  items,
  tone = "dark",
}: {
  items: NavigationItem[];
  tone?: NavbarTone;
}) {
  const navItems = normalizeNavigationItems(items);

  if (navItems.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Primary" className="hidden xl:block">
      <DesktopNavList items={navItems} level={0} tone={tone} onNavigate={() => {}} />
    </nav>
  );
}