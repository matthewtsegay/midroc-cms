import { describe, expect, it } from "vitest";

import type { NavigationItem } from "@/lib/api/types";

import {
  findNavigationItem,
  hasNavigationTarget,
  normalizeNavigationItems,
  resolveNavigationTarget,
} from "./navigation-links";

function navItem(overrides: Partial<NavigationItem> = {}): NavigationItem {
  return {
    title: "Item",
    link_type: "PAGE",
    href: "/pages/about-us",
    open_new_tab: false,
    display_order: 1,
    children: [],
    ...overrides,
  };
}

describe("resolveNavigationTarget", () => {
  it("keeps a PAGE href exactly as the API supplied it", () => {
    expect(
      resolveNavigationTarget(
        navItem({ href: "/pages/about-us", page_slug: "about-us" }),
      ),
    ).toEqual({
      href: "/pages/about-us",
      external: false,
      newTab: false,
    });
  });

  it("keeps INTERNAL destinations such as /careers", () => {
    expect(
      resolveNavigationTarget(
        navItem({ link_type: "INTERNAL", href: "/careers" }),
      ),
    ).toEqual({ href: "/careers", external: false, newTab: false });
  });

  it("marks external http(s) links and honors open_new_tab", () => {
    expect(
      resolveNavigationTarget(
        navItem({
          link_type: "EXTERNAL",
          href: "https://example.com/partner",
          open_new_tab: true,
        }),
      ),
    ).toEqual({
      href: "https://example.com/partner",
      external: true,
      newTab: true,
    });
  });

  it("rejects non-http external protocols", () => {
    expect(
      resolveNavigationTarget(
        navItem({
          link_type: "EXTERNAL",
          href: "javascript:alert(1)",
        }),
      ),
    ).toBeNull();

    expect(
      resolveNavigationTarget(
        navItem({
          link_type: "EXTERNAL",
          href: "ftp://example.com/file",
        }),
      ),
    ).toBeNull();
  });

  it("never links a NONE item even when a href is present", () => {
    expect(
      resolveNavigationTarget(
        navItem({ link_type: "NONE", href: "/ignored" }),
      ),
    ).toBeNull();
  });

  it("treats missing, empty, and unsafe internal hrefs as non-clickable", () => {
    expect(resolveNavigationTarget(navItem({ href: null }))).toBeNull();
    expect(resolveNavigationTarget(navItem({ href: "   " }))).toBeNull();
    expect(
      resolveNavigationTarget(navItem({ href: "javascript:alert(1)" })),
    ).toBeNull();
  });

  it("allows fragment destinations without rewriting them", () => {
    expect(resolveNavigationTarget(navItem({ href: "/#section" }))).toEqual({
      href: "/#section",
      external: false,
      newTab: false,
    });
  });
});

describe("navigation helpers", () => {
  it("exposes whether an item has a usable target", () => {
    expect(hasNavigationTarget(navItem())).toBe(true);
    expect(hasNavigationTarget(navItem({ link_type: "NONE", href: null }))).toBe(
      false,
    );
  });

  it("finds a nested utility destination depth-first", () => {
    const items = [
      navItem({
        title: "Who We Are",
        link_type: "NONE",
        href: null,
        children: [
          navItem({
            title: "Careers",
            link_type: "INTERNAL",
            href: "/careers",
          }),
        ],
      }),
    ];

    expect(findNavigationItem(items, (item) => item.href === "/careers")?.title).toBe(
      "Careers",
    );
    expect(findNavigationItem(items, (item) => item.href === "/missing")).toBeNull();
  });

  it("filters inactive items, sorts by display order, and caps depth at three levels", () => {
    const items = [
      navItem({
        title: "Second",
        display_order: 2,
        children: [
          navItem({
            title: "Child 2",
            display_order: 2,
            children: [
              navItem({
                title: "Grandchild",
                display_order: 1,
                children: [navItem({ title: "Too deep", display_order: 1 })],
              }),
            ],
          }),
          navItem({
            title: "Hidden child",
            display_order: 1,
            is_active: false as unknown as never,
          } as unknown as NavigationItem),
          navItem({ title: "Child 1", display_order: 1 }),
        ],
      }),
      navItem({
        title: "Hidden top",
        display_order: 0,
        is_active: false as unknown as never,
      } as unknown as NavigationItem),
      navItem({ title: "First", display_order: 1 }),
    ];

    const normalized = normalizeNavigationItems(items);

    expect(normalized.map((item) => item.title)).toEqual(["First", "Second"]);
    expect(normalized[1].children.map((item) => item.title)).toEqual([
      "Child 1",
      "Child 2",
    ]);
    expect(normalized[1].children[1].children[0].title).toBe("Grandchild");
    expect(normalized[1].children[1].children[0].children).toEqual([]);
  });
});
