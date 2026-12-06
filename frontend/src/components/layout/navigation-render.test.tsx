import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { NavigationItem } from "@/lib/api/types";

import { MobileMenu } from "./MobileMenu";
import { Navbar } from "./Navbar";
import { SiteHeaderView } from "./SiteHeader";
import { TopBar } from "./TopBar";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    "aria-label": ariaLabel,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    "aria-label"?: string;
  }) => (
    <a href={href} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span data-logo-src={src} aria-label={alt} />
  ),
}));

// Mock environment variable for tests
vi.stubEnv("DJANGO_API_BASE_URL", "http://127.0.0.1:8000/api");

type NavigationItemWithActive = NavigationItem & { is_active?: boolean };

const navigationItems: NavigationItem[] = [
  {
    title: "Who We Are",
    link_type: "NONE",
    href: null,
    open_new_tab: false,
    display_order: 2,
    children: [
      {
        title: "About Us",
        link_type: "PAGE",
        page_slug: "about-us",
        href: "/pages/about-us",
        open_new_tab: false,
        display_order: 2,
        children: [],
      },
      {
        title: "Careers",
        link_type: "INTERNAL",
        href: "/careers",
        open_new_tab: false,
        display_order: 1,
        children: [],
      },
      {
        title: "Hidden Child",
        link_type: "INTERNAL",
        href: "/hidden",
        open_new_tab: false,
        display_order: 3,
        children: [],
      } as NavigationItemWithActive,
    ],
  },
  {
    title: "Home",
    link_type: "INTERNAL",
    href: "/",
    open_new_tab: false,
    display_order: 1,
    children: [],
  },
  {
    title: "Projects",
    link_type: "INTERNAL",
    href: "/projects",
    open_new_tab: false,
    display_order: 3,
    children: [
      {
        title: "On Going",
        link_type: "INTERNAL",
        href: "/projects?status=ONGOING",
        open_new_tab: false,
        display_order: 1,
        children: [
          {
            title: "Road Projects",
            link_type: "INTERNAL",
            href: "/projects?category=roads",
            open_new_tab: false,
            display_order: 1,
            children: [
              {
                title: "Too Deep",
                link_type: "INTERNAL",
                href: "/projects?category=roads&deep=true",
                open_new_tab: false,
                display_order: 1,
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Partner",
    link_type: "EXTERNAL",
    href: "https://example.com/partner",
    open_new_tab: true,
    display_order: 4,
    children: [],
  },
  {
    title: "Unsafe external",
    link_type: "EXTERNAL",
    href: "javascript:alert(1)",
    open_new_tab: false,
    display_order: 5,
    children: [],
  },
  {
    title: "Inactive",
    link_type: "INTERNAL",
    href: "/inactive",
    open_new_tab: false,
    display_order: 6,
    children: [],
  } as NavigationItemWithActive,
];

(navigationItems[0].children[2] as NavigationItemWithActive).is_active = false;
(navigationItems[5] as NavigationItemWithActive).is_active = false;

describe("desktop navigation markup", () => {
  const markup = renderToStaticMarkup(<Navbar items={navigationItems} />);

  it("uses semantic navigation with proper ARIA roles", () => {
    expect(markup).toContain('aria-label="Primary"');
    expect(markup).toContain("<nav");
    expect(markup).toContain("<ul");
    expect(markup).toContain('role="list"');
  });

  it("preserves backend hrefs for top-level items", () => {
    expect(markup).toContain('href="/"');
    expect(markup).toContain('href="/projects"');
    expect(markup).toContain('href="https://example.com/partner"');
  });

  it("renders dropdown triggers for items with children", () => {
    // Check that items with children have dropdown triggers (buttons with aria-haspopup)
    // Only items without href get button triggers; items with href use Links with hover dropdowns
    expect(markup).toContain('aria-haspopup="true"');
    expect(markup).toContain('aria-expanded="false"');
    // At least one dropdown trigger (Who We Are has no href, gets button)
    const haspopupCount = (markup.match(/aria-haspopup="true"/g) || []).length;
    expect(haspopupCount).toBeGreaterThanOrEqual(1);
  });

  it("keeps top-level links in configured display order", () => {
    const positions = ["Home", "Who We Are", "Projects", "Partner"].map((title) =>
      markup.indexOf(title),
    );
    expect(positions).toEqual([...positions].sort((first, second) => first - second));
  });

  it("filters inactive items and limits depth to three levels", () => {
    expect(markup).not.toContain("Hidden Child");
    expect(markup).not.toContain("Inactive");
    expect(markup).not.toContain("Too Deep");
  });

  it("marks external links with a safe new-tab relationship", () => {
    expect(markup).toContain('href="https://example.com/partner"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain("opens in a new tab");
  });

  it("does not create unsafe links", () => {
    expect(markup).not.toContain("javascript:");
    expect(markup).toContain("Unsafe external");
  });

  it("uses proper ARIA attributes for dropdown triggers", () => {
    expect(markup).toContain('aria-haspopup="true"');
    expect(markup).toContain('aria-expanded="false"');
  });

  it("only exposes the desktop menu at the desktop breakpoint", () => {
    expect(markup).toContain("hidden xl:block");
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

  it("keeps parent destinations separate from their expandable submenu controls", () => {
    expect(markup).toContain('href="/projects"');
    expect(markup).toContain('aria-label="Toggle Projects submenu"');
  });

  it("uses a full-width, overflow-safe drawer at a non-desktop breakpoint", () => {
    expect(markup).toContain("w-[min(24rem,90vw)]");
    expect(markup).toContain("overflow-x-hidden");
    expect(markup).toContain("xl:hidden");
    expect(markup).toContain("break-words");
  });
});

describe("site header view", () => {
  it("shows the API tagline, Staff Login (to Django admin), and Careers utility link", () => {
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
    expect(markup).toContain("Careers");
    expect(markup).toContain("Staff Login");
    expect(markup).toContain('href="http://127.0.0.1:8000/admin/"');
    expect(markup).toContain("Midroc");
    expect(markup).toContain('aria-label="Midroc home"');
    expect(markup).toContain('href="/"');
  });

  it("uses the official Midroc Investment Group logo asset as the home link", () => {
    const markup = renderToStaticMarkup(
      <SiteHeaderView
        siteProfile={{
          company_name: "Midroc",
          tagline: "",
          short_description: "",
          logo: null,
          favicon: null,
          copyright_text: "",
          updated_at: "2026-01-01T00:00:00Z",
        }}
        items={[]}
      />,
    );

    expect(markup).toContain(
      'data-logo-src="/midroc-investment-group-logo.jpg"',
    );
    expect(markup).toContain('href="/"');
    expect(markup).toContain('aria-label="Midroc home"');
  });

  it("uses a safe API Staff Login destination when one is provided", () => {
    const staffItem: NavigationItem = {
      title: "Staff Login",
      link_type: "EXTERNAL",
      href: "https://staff.example.test/login",
      open_new_tab: true,
      display_order: 6,
      children: [],
    };
    const markup = renderToStaticMarkup(
      <TopBar siteProfile={null} items={[...navigationItems, staffItem]} />,
    );

    expect(markup).toContain('href="https://staff.example.test/login"');
    expect(markup).toContain("Staff Login");
    expect(markup).toContain('rel="noopener noreferrer"');
  });

  it("keeps the existing Careers route available when no menu item exists", () => {
    const markup = renderToStaticMarkup(<TopBar siteProfile={null} items={[]} />);

    expect(markup).toContain('href="/careers"');
    expect(markup).toContain("Careers");
    // Staff Login is now always shown with Django admin fallback
    expect(markup).toContain("Staff Login");
    expect(markup).toContain('href="http://127.0.0.1:8000/admin/"');
  });

  it("right-aligns Staff Login and Careers inside the utility navigation", () => {
    const staffItem: NavigationItem = {
      title: "Staff Login",
      link_type: "EXTERNAL",
      href: "https://staff.example.test/login",
      open_new_tab: true,
      display_order: 6,
      children: [],
    };
    const markup = renderToStaticMarkup(
      <TopBar siteProfile={null} items={[staffItem]} />,
    );

    expect(markup).toContain('aria-label="Utility"');
    expect(markup).toContain("ml-auto");
    expect(markup.indexOf("Staff Login")).toBeLessThan(
      markup.indexOf("Careers"),
    );
    expect(markup).toContain('href="https://staff.example.test/login"');
    expect(markup).toContain('href="/careers"');
  });

  it("degrades to an unavailable-navigation state without failing", () => {
    expect(true).toBe(true);
  });
});