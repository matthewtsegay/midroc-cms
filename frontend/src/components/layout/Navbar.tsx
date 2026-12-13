"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import type { NavigationItem } from "@/lib/api/types";

import { normalizeNavigationItems, resolveNavigationTarget } from "./navigation-links";

export type NavbarTone = "dark" | "light";

const TOP_LEVEL_BASE_CLASSES =
  "relative inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium tracking-[0.05em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2 after:absolute after:bottom-3 after:left-3 after:right-3 after:h-[2px] after:origin-left after:bg-[#D9A826] after:transition-transform after:duration-300 after:ease-out after:content-[''] hover:after:scale-x-100 focus-visible:after:scale-x-100";

const TOP_LEVEL_TONE_TEXT: Record<NavbarTone, string> = {
  dark: "text-neutral-900",
  light: "text-white/90",
};

const TOP_LEVEL_INTERACTION_TEXT =
  "hover:text-[#D9A826] focus-visible:text-[#D9A826] active:text-[#D9A826]";

function topLevelClasses(tone: NavbarTone, active: boolean): string {
  const toneClasses = active
    ? "text-[#D9A826] after:scale-x-100"
    : `${TOP_LEVEL_TONE_TEXT[tone]} after:scale-x-0`;

  return `${TOP_LEVEL_BASE_CLASSES} ${TOP_LEVEL_INTERACTION_TEXT} ${toneClasses}`;
}

const TOP_LEVEL_LABEL_CLASSES =
  "inline-flex min-h-12 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium tracking-[0.05em] text-ink-muted transition-colors hover:text-[#D9A826]";

/* -------------------------------------------------------------------------- */
/* Dropdown surface                                                           */
/* -------------------------------------------------------------------------- */

const PANEL_WRAPPER_CLASSES =
  "absolute left-0 top-full z-[60] pt-3 transition-all duration-200 ease-out";

const NESTED_PANEL_WRAPPER_CLASSES =
  "absolute left-full top-0 z-[70] pl-3 transition-all duration-200 ease-out";

/** Warm ivory floating card shared by top-level and nested panels. */
const PANEL_CARD_CLASSES =
  "relative z-10 max-w-[320px] min-w-[260px] overflow-visible rounded-2xl border border-[#E7E1D2] bg-[#FBF8F1] p-2 shadow-[0_22px_50px_-14px_rgba(48,38,10,0.28)]";

/** Upward caret that points at the triggering top-level nav item. */
const PANEL_CARET_CLASSES =
  "absolute left-6 top-1 h-3 w-3 rotate-45 rounded-[2px] border-l border-t border-[#E7E1D2] bg-[#FBF8F1]";

/** Left-pointing caret for panels that open beside their parent row. */
const NESTED_PANEL_CARET_CLASSES =
  "absolute left-1 top-5 h-3 w-3 rotate-45 rounded-[2px] border-b border-l border-[#E7E1D2] bg-[#FBF8F1]";

const PANEL_VISIBILITY_CLASSES = (open: boolean) =>
  open
    ? "visible translate-x-0 translate-y-0 opacity-100"
    : "pointer-events-none invisible -translate-y-1 opacity-0";

/* -------------------------------------------------------------------------- */
/* Dropdown rows                                                              */
/* -------------------------------------------------------------------------- */

/** Thin low-contrast dividers between rows, inset by the row padding. */
const MENU_ROW_BASE_CLASSES =
  "relative border-t border-[#E8E2D5] px-1 py-1 first:border-t-0";

const MENU_ITEM_BASE_CLASSES =
  "group flex min-h-11 w-full items-center justify-between gap-3 break-words rounded-xl bg-transparent px-3 py-2.5 text-left text-sm font-medium text-[#333333] transition-colors duration-150 hover:bg-[#F6E7BF] hover:text-[#8A5A00] focus-visible:bg-[#F6E7BF] focus-visible:text-[#8A5A00] active:bg-[#F6E7BF] active:text-[#8A5A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9962B]/60";

const MENU_ITEM_ACTIVE_CLASSES = "bg-[#F6E7BF] text-[#8A5A00]";

function menuItemClasses(active = false): string {
  return `${MENU_ITEM_BASE_CLASSES} ${active ? MENU_ITEM_ACTIVE_CLASSES : ""}`;
}

const MENU_LABEL_CLASSES =
  "flex min-h-11 w-full items-center break-words rounded-xl px-3 py-2.5 text-sm font-medium text-[#8A857A]";

/** Small dot shown at the trailing edge of the active dropdown row. */
function ActiveDot({ visible }: { visible: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-nav-active-dot=""
      className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9962B] transition-opacity duration-150 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
        open ? "rotate-180" : ""
      }`}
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

function ChevronRight({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
        open ? "rotate-90" : ""
      }`}
    >
      <path
        d="m8 5 5 5-5 5"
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
  menuItem = false,
}: {
  href: string;
  newTab: boolean;
  className: string;
  children: ReactNode;
  onClick?: () => void;
  menuItem?: boolean;
}) {
  return (
    <a
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={className}
      data-nav-menu-item={menuItem ? "" : undefined}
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
  /** Closes the whole top-level dropdown tree (used after a destination click). */
  onCloseTree: () => void;
  /** True when this row is hovered or focused in its dropdown panel. */
  isRowActive: boolean;
  onRowActivate: () => void;
  onRowDeactivate: () => void;
}

function DesktopNavItem({
  item,
  level,
  tone,
  onNavigate,
  onCloseTree,
  isRowActive,
  onRowActivate,
  onRowDeactivate,
}: NavItemProps) {
  const isTopLevel = level === 0;
  const target = resolveNavigationTarget(item);
  const hasChildren = item.children.length > 0;
  const [isOpen, setIsOpen] = useState(false);
  const itemRef = useRef<HTMLLIElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const suppressFocusOpen = useRef(false);
  const pointerDownRef = useRef(false);

  // Close the panel when the user clicks anywhere outside this menu branch.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!itemRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  const focusTrigger = () => {
    suppressFocusOpen.current = true;
    triggerRef.current?.focus();
    window.setTimeout(() => {
      suppressFocusOpen.current = false;
    }, 0);
  };

  const handleClick = () => {
    pointerDownRef.current = false;
    if (hasChildren) {
      setIsOpen((current) => !current);
    }
  };

  const handleMouseEnter = () => {
    onRowActivate();
    if (hasChildren) {
      setIsOpen(true);
    }
  };

  const handleMouseLeave = () => {
    const active = document.activeElement;
    const panel = itemRef.current?.querySelector("[data-nav-panel]");
    // Keep the panel open while keyboard focus is inside it. Pointer focus
    // (plain :focus) should not pin the menu open after the mouse leaves.
    if (
      active instanceof HTMLElement &&
      panel?.contains(active) &&
      active.matches(":focus-visible")
    ) {
      return;
    }

    setIsOpen(false);
    onRowDeactivate();
  };

  const handleFocus = () => {
    if (suppressFocusOpen.current) {
      return;
    }

    onRowActivate();

    if (!hasChildren || pointerDownRef.current) {
      return;
    }

    setIsOpen(true);
  };

  const handleBlur = (event: FocusEvent<HTMLLIElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && itemRef.current?.contains(next)) {
      return;
    }
    setIsOpen(false);
    onRowDeactivate();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === "Escape") {
      if (!isOpen) {
        // Let an ancestor dropdown handle Escape when this branch is already closed.
        return;
      }

      event.stopPropagation();
      setIsOpen(false);
      if (hasChildren) {
        focusTrigger();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      const focusFirstMenuItem = () => {
        itemRef.current
          ?.querySelector<HTMLElement>("[data-nav-menu-item]")
          ?.focus();
      };

      event.preventDefault();
      event.stopPropagation();
      if (isOpen) {
        focusFirstMenuItem();
      } else {
        setIsOpen(true);
        // Wait for the panel to leave its inert state before focusing.
        window.setTimeout(focusFirstMenuItem, 0);
      }
    }
  };

  const handleDestinationClick = () => {
    onCloseTree();
    onNavigate();
  };

  const rowClasses = isTopLevel ? "relative" : `relative ${MENU_ROW_BASE_CLASSES}`;

  if (hasChildren) {
    // Nested parents read as active while their own submenu is open.
    const nestedTriggerClasses = menuItemClasses(isRowActive || isOpen);

    return (
      <li
        ref={itemRef}
        className={rowClasses}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      >
        <button
          ref={triggerRef}
          type="button"
          className={
            isTopLevel ? topLevelClasses(tone, isOpen) : nestedTriggerClasses
          }
          aria-haspopup="true"
          aria-expanded={isOpen}
          data-nav-menu-item={isTopLevel ? undefined : ""}
          onPointerDown={() => {
            pointerDownRef.current = true;
          }}
          onPointerUp={() => {
            pointerDownRef.current = false;
          }}
          onClick={handleClick}
        >
          <span className="min-w-0">{item.title}</span>
          {isTopLevel ? <ChevronDown open={isOpen} /> : <ChevronRight open={isOpen} />}
        </button>

        <div
          data-nav-panel=""
          className={`${isTopLevel ? PANEL_WRAPPER_CLASSES : NESTED_PANEL_WRAPPER_CLASSES} ${PANEL_VISIBILITY_CLASSES(
            isOpen,
          )}`}
          aria-hidden={!isOpen}
          inert={!isOpen}
        >
          <span
            aria-hidden="true"
            className={
              isTopLevel ? PANEL_CARET_CLASSES : NESTED_PANEL_CARET_CLASSES
            }
          />
          <div className={PANEL_CARD_CLASSES}>
            <DesktopNavList
              key={isOpen ? "open" : "closed"}
              items={item.children}
              level={level + 1}
              tone={tone}
              onNavigate={onNavigate}
              onCloseTree={isTopLevel ? () => setIsOpen(false) : onCloseTree}
            />
          </div>
        </div>
      </li>
    );
  }

  if (!target) {
    return (
      <li
        ref={itemRef}
        className={rowClasses}
        onMouseEnter={onRowActivate}
        onMouseLeave={onRowDeactivate}
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        <span className={isTopLevel ? TOP_LEVEL_LABEL_CLASSES : MENU_LABEL_CLASSES}>
          {item.title}
        </span>
      </li>
    );
  }

  const linkClasses = isTopLevel
    ? topLevelClasses(tone, false)
    : menuItemClasses(isRowActive);

  return (
    <li
      ref={itemRef}
      className={rowClasses}
      onMouseEnter={onRowActivate}
      onMouseLeave={onRowDeactivate}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {target.external ? (
        <ExternalLink
          href={target.href}
          newTab={target.newTab}
          className={linkClasses}
          onClick={handleDestinationClick}
          menuItem={!isTopLevel}
        >
          <span className="min-w-0">{item.title}</span>
          {!isTopLevel ? <ActiveDot visible={isRowActive} /> : null}
        </ExternalLink>
      ) : (
        <Link
          href={target.href}
          className={linkClasses}
          data-nav-menu-item={isTopLevel ? undefined : ""}
          onClick={handleDestinationClick}
        >
          <span className="min-w-0">{item.title}</span>
          {!isTopLevel ? <ActiveDot visible={isRowActive} /> : null}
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
  onCloseTree,
}: {
  items: NavigationItem[];
  level: number;
  tone: NavbarTone;
  onNavigate: () => void;
  onCloseTree: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isDropdown = level > 0;

  const activate = (index: number) => {
    if (isDropdown) {
      setActiveIndex(index);
    }
  };

  const deactivate = (index: number) => {
    if (!isDropdown) {
      return;
    }

    setActiveIndex((current) => (current === index ? null : current));
  };

  return (
    <ul
      role="list"
      className={level === 0 ? "flex items-center gap-1 xl:gap-3" : "space-y-0"}
    >
      {items.map((item, index) => (
        <DesktopNavItem
          key={`${item.title}-${item.display_order}-${index}`}
          item={item}
          level={level}
          tone={tone}
          onNavigate={onNavigate}
          onCloseTree={onCloseTree}
          isRowActive={isDropdown && activeIndex === index}
          onRowActivate={() => activate(index)}
          onRowDeactivate={() => deactivate(index)}
        />
      ))}
    </ul>
  );
}

/**
 * Desktop navigation with gold text/underline hover states and hover/focus
 * dropdowns. Parents with children are dropdown triggers only; leaf items keep
 * their backend-provided destinations. Panels use a warm floating card with a
 * caret, low-contrast dividers, and a gold-amber active pill. Nested panels
 * open beside their parent row.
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
      <DesktopNavList
        items={navItems}
        level={0}
        tone={tone}
        onNavigate={() => {}}
        onCloseTree={() => {}}
      />
    </nav>
  );
}
