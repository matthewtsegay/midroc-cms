"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { NavigationItem } from "@/lib/api/types";

import { normalizeNavigationItems, resolveNavigationTarget } from "./navigation-links";

const TOP_LEVEL_LINK_CLASSES =
  "flex min-h-12 w-full items-center break-words rounded-lg px-3 py-2.5 pr-12 text-base font-semibold text-brand-dark transition-colors hover:bg-brand-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2";

const TOP_LEVEL_LABEL_CLASSES =
  "flex min-h-12 items-center break-words px-3 py-2.5 pr-12 text-base font-semibold text-ink-muted";

const NESTED_LINK_CLASSES =
  "flex min-h-11 w-full items-center break-words rounded-lg px-3 py-2 pr-12 text-sm text-ink transition-colors hover:bg-brand-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2";

const NESTED_LABEL_CLASSES =
  "flex min-h-11 items-center break-words px-3 py-2 pr-12 text-sm text-ink-muted";

const NESTED_SUMMARY_CLASSES =
  "flex min-h-11 w-full cursor-pointer list-none items-center justify-between gap-2 break-words rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-brand-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden";

const SUBMENU_TOGGLE_CLASSES =
  "absolute right-1 top-0 inline-flex h-11 w-10 shrink-0 cursor-pointer list-none items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-brand-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden";

function MobileChevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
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

function MobileNavList({
  items,
  level,
  onNavigate,
}: {
  items: NavigationItem[];
  level: number;
  onNavigate: () => void;
}) {
  return (
    <ul
      role="list"
      className={
        level === 0
          ? "space-y-1"
          : "mt-1 space-y-1 border-l border-line pl-2"
      }
    >
      {items.map((item, index) => (
        <MobileNavItem
          key={`${item.title}-${item.display_order}-${index}`}
          item={item}
          level={level}
          onNavigate={onNavigate}
        />
      ))}
    </ul>
  );
}

function MobileNavItem({
  item,
  level,
  onNavigate,
}: {
  item: NavigationItem;
  level: number;
  onNavigate: () => void;
}) {
  const isTopLevel = level === 0;
  const target = resolveNavigationTarget(item);

  if (item.children.length > 0) {
    if (!target) {
      return (
        <li>
          <details className="group">
            <summary className={NESTED_SUMMARY_CLASSES}>
              <span className="min-w-0 text-ink-muted">{item.title}</span>
              <MobileChevron />
            </summary>
            <MobileNavList
              items={item.children}
              level={level + 1}
              onNavigate={onNavigate}
            />
          </details>
        </li>
      );
    }

    return (
      <li>
        <div className="relative">
          {target.external ? (
            <a
              href={target.href}
              target={target.newTab ? "_blank" : undefined}
              rel={target.newTab ? "noopener noreferrer" : undefined}
              onClick={onNavigate}
              className={
                isTopLevel ? TOP_LEVEL_LINK_CLASSES : NESTED_LINK_CLASSES
              }
            >
              {item.title}
              {target.newTab ? (
                <span className="sr-only"> (opens in a new tab)</span>
              ) : null}
            </a>
          ) : (
            <Link
              href={target.href}
              onClick={onNavigate}
              className={
                isTopLevel ? TOP_LEVEL_LINK_CLASSES : NESTED_LINK_CLASSES
              }
            >
              {item.title}
            </Link>
          )}

          <details className="group">
            <summary
              aria-label={`Toggle ${item.title} submenu`}
              className={SUBMENU_TOGGLE_CLASSES}
            >
              <span className="sr-only">Toggle {item.title} submenu</span>
              <MobileChevron />
            </summary>
            <MobileNavList
              items={item.children}
              level={level + 1}
              onNavigate={onNavigate}
            />
          </details>
        </div>
      </li>
    );
  }

  if (!target) {
    return (
      <li>
        <span
          className={
            isTopLevel ? TOP_LEVEL_LABEL_CLASSES : NESTED_LABEL_CLASSES
          }
        >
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
          onClick={onNavigate}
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
      <Link href={target.href} onClick={onNavigate} className={linkClasses}>
        {item.title}
      </Link>
    </li>
  );
}

/**
 * Mobile navigation drawer.
 * Uses a native modal `<dialog>` so Escape handling, focus containment, and
 * focus restoration to the trigger are provided by the browser.
 */
export function MobileMenu({ items }: { items: NavigationItem[] }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const navItems = normalizeNavigationItems(items);

  function openMenu() {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) {
      return;
    }

    dialog.showModal();
    setOpen(true);
  }

  function closeMenu() {
    const dialog = dialogRef.current;

    if (dialog?.open) {
      dialog.close();
    }

    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1280px)");

    function handleDesktopChange() {
      if (!desktopQuery.matches) {
        return;
      }

      const dialog = dialogRef.current;
      if (dialog?.open) {
        dialog.close();
      }
      setOpen(false);
    }

    desktopQuery.addEventListener("change", handleDesktopChange);

    return () => {
      desktopQuery.removeEventListener("change", handleDesktopChange);
    };
  }, []);

  if (navItems.length === 0) {
    return null;
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line bg-surface-raised text-brand-dark transition-colors hover:bg-brand-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 xl:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
        >
          <path
            d="M4 7h16M4 12h16M4 17h16"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
        <span className="sr-only">Open main menu</span>
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-menu"
        aria-labelledby="mobile-menu-title"
        onClose={() => setOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          closeMenu();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeMenu();
          }
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            closeMenu();
          }
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-brand-dark/60 xl:hidden"
      >
        <div className="ml-auto flex h-full w-[min(24rem,90vw)] flex-col overflow-x-hidden border-l border-white/20 bg-surface-raised shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/15 bg-brand-dark px-4 py-3">
            <h2
              id="mobile-menu-title"
              className="text-xs font-semibold uppercase tracking-[0.2em] text-white"
            >
              Menu
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMenu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/25 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav
            key={open ? "open" : "closed"}
            aria-label="Mobile primary"
            className="flex-1 overflow-y-auto px-3 py-4"
          >
            <MobileNavList items={navItems} level={0} onNavigate={closeMenu} />
          </nav>
        </div>
      </dialog>
    </>
  );
}