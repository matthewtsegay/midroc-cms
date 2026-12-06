import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { NavigationItem } from "@/lib/api/types";

import { MobileMenu } from "./MobileMenu";
import { Navbar } from "./Navbar";
import { SiteHeaderView } from "./SiteHeader";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: () => null,
}));

const navigationItems: NavigationItem[] = [
  {
    title: "Who We Are",
    link_type: "NONE",
    href: null,
    open_new_tab: false,
    display_order: 1,
    children: [
      {
        title: "About Us",
        link_type: "PAGE",
        page_slug: "about-us",
        href: "/pages/about-us",
        open_new_tab: false,
        display_order: 1,
        children: [],
      },
      {
        title: "Careers",
        link_type: "INTERNAL",
        href: "/careers",
        open_new_tab: false,
        display_order: 2,
        children: [],
      },
    ],
  },
  {
    title: "Projects",
    link_type: "INTERNAL",
    href: "/projects",
    open_new_tab: false,
    display_order: 2,
    children: [],
  },
  {
    title: "Partner",
    link_type: "EXTERNAL",
    href: "https://example.com/partner",
    open_new_tab: true,
    display_order: 3,
    children: [],
  },
  {
    title: "Unsafe external",
    link_type: "EXTERNAL",
    href: "javascript:alert(1)",
    open_new_tab: false,
    display_order: 4,
    children: [],
  },
  {
    title: "Non-clickable label",
    link_type: "NONE",
    href: null,
    open_new_tab: false,
    display_order: 5,
    children: [],
  },
];

describe("desktop navigation markup", () => {
  const markup = renderToStaticMarkup(<Navbar items={navigationItems} />);

  it("uses semantic navigation and native disclosure elements", () => {
    expect(markup).toContain('aria-label="Primary"');
    expect(markup).toContain("<details");
    expect(markup).toContain("<summary");
    expect(markup).toContain("<ul");
  });

  it("preserves backend hrefs and nested structure", () => {
    expect(markup).toContain('href="/pages/about-us"');
    expect(markup).toContain('href="/careers"');
    expect(markup).toContain('href="/projects"');
    expect(markup).toContain("About Us");
    expect(markup).toContain("Careers");
  });

  it("marks external links with a safe new-tab relationship", () => {
    expect(markup).toContain('href="https://example.com/partner"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain("opens in a new tab");
  });

  it("does not create unsafe links or unnecessary menu roles", () => {
    expect(markup).not.toContain("javascript:");
    expect(markup).not.toContain('role="menu"');
    expect(markup).not.toContain('role="menuitem"');
    expect(markup).toContain("Unsafe external");
    expect(markup).toContain("Non-clickable label");
  });
});

describe("mobile navigation markup", () => {
  const markup = renderToStaticMarkup(<MobileMenu items={navigationItems} />);

  it("uses a native modal dialog trigger with accessible state", () => {
    expect(markup).toContain("<dialog");
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-controls="mobile-menu"');
    expect(markup).toContain('id="mobile-menu"');
    expect(markup).toContain("Open main menu");
    expect(markup).toContain("Close menu");
  });

  it("renders nested disclosures and the same safe destinations", () => {
    expect(markup).toContain("<details");
    expect(markup).toContain('aria-label="Mobile primary"');
    expect(markup).toContain('href="/pages/about-us"');
    expect(markup).toContain('href="https://example.com/partner"');
    expect(markup).not.toContain("javascript:");
    expect(markup).not.toContain('role="menu"');
  });
});

describe("site header view", () => {
  it("shows the API tagline and Careers utility link without Staff Login", () => {
    const markup = renderToStaticMarkup(
      <SiteHeaderView
        siteProfile={{
          company_name: "Midroc",
          tagline: "Building lasting value",
          short_description: "A diversified group.",
          logo: null,
          favicon: null,
          copyright_text: "",
          updated_at: "2026-01-01T00:00:00Z",
        }}
        items={navigationItems}
      />,
    );

    expect(markup).toContain("Building lasting value");
    expect(markup).toContain('href="/careers"');
    expect(markup).toContain("Midroc");
    expect(markup).not.toContain("Staff Login");
  });

  it("degrades to an unavailable-navigation state without failing", () => {
    const markup = renderToStaticMarkup(
      <SiteHeaderView
        siteProfile={null}
        items={[]}
        navigationFailed
      />,
    );

    expect(markup).toContain("Midroc");
    expect(markup).toContain("Navigation unavailable");
    expect(markup).not.toContain("<details");
  });
});
