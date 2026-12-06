import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import type {
  ContactChannel,
  NavigationItem,
  OfficeLocation,
  SiteProfile,
} from "@/lib/api/types";

import {
  FooterFallback,
  FooterView,
  resolveChannelTarget,
} from "./Footer";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: () => null,
}));

const siteProfile: SiteProfile = {
  company_name: "Midroc",
  tagline: "Building lasting value",
  short_description: "A diversified group.",
  logo: null,
  favicon: null,
  copyright_text: "",
  updated_at: "2026-01-01T00:00:00Z",
};

const navigationItems: NavigationItem[] = [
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
    title: "Group label",
    link_type: "NONE",
    href: null,
    open_new_tab: false,
    display_order: 2,
    children: [],
  },
  {
    title: "Partner site",
    link_type: "EXTERNAL",
    href: "https://example.com/partner",
    open_new_tab: true,
    display_order: 3,
    children: [],
  },
];

const channels: ContactChannel[] = [
  {
    channel_type: "WEBSITE",
    label: "Website",
    value: "https://midroc.example",
    display_order: 3,
  },
  {
    channel_type: "PHONE",
    label: "Phone",
    value: "+251 11 123 4567",
    display_order: 2,
  },
  {
    channel_type: "EMAIL",
    label: "Email",
    value: "info@midroc.example",
    display_order: 1,
  },
  {
    channel_type: "FAX",
    label: "Fax",
    value: "011 123 4567",
    display_order: 4,
  },
];

const office: OfficeLocation = {
  name: "Head Office",
  address: "Bole Road\nAddis Ababa",
  city: "Addis Ababa",
  country: "Ethiopia",
  map_embed_url: "https://maps.example/embed",
  latitude: null,
  longitude: null,
  is_primary: true,
  channels,
};

describe("FooterView", () => {
  const markup = renderToStaticMarkup(
    <FooterView
      siteProfile={siteProfile}
      navigationItems={navigationItems}
      office={office}
    />,
  );

  it("renders the approved footer columns and real office data", () => {
    expect(markup).toContain("Quick Links");
    expect(markup).toContain("Office Location");
    expect(markup).toContain("Get in Touch");
    expect(markup).toContain("Head Office");
    expect(markup).toContain("Bole Road");
    expect(markup).toContain("Addis Ababa, Ethiopia");
  });

  it("uses the brighter contact card over the approved main footer token", () => {
    expect(markup).toContain("bg-brand-footer-main");
    expect(markup).toContain("bg-brand-footer-card");
    expect(markup).toContain("lg:-my-6");
    expect(markup).toContain("Get in Touch");
  });

  it("uses the approved exact footer color tokens", () => {
    const styles = readFileSync(
      path.join(process.cwd(), "src", "app", "globals.css"),
      "utf8",
    );

    expect(styles).toContain("--brand-footer-main: #165341;");
    expect(styles).toContain("--brand-footer-card: #1b4d3e;");
    expect(styles).toContain("--brand-gold: #c9a227;");
  });

  it("keeps the footer fallback on the main footer color", () => {
    const fallback = renderToStaticMarkup(<FooterFallback />);

    expect(fallback).toContain("bg-brand-footer-main");
    expect(fallback).not.toContain("bg-brand-dark");
  });

  it("does not invent Amharic copy", () => {
    expect(markup).not.toMatch(/[\u1200-\u137f]/);
  });

  it("uses only safe public contact channels", () => {
    expect(markup).toContain('href="tel:+251111234567"');
    expect(markup).toContain('href="tel:0111234567"');
    expect(markup).toContain('href="mailto:info@midroc.example"');
    expect(markup).toContain('href="https://midroc.example"');
    expect(markup).not.toContain("javascript:");
  });

  it("orders channels by display_order", () => {
    expect(markup.indexOf("mailto:info@midroc.example")).toBeLessThan(
      markup.indexOf("tel:+251111234567"),
    );
  });

  it("uses top-level API quick links without rewriting hrefs", () => {
    expect(markup).toContain('href="/pages/about-us"');
    expect(markup).toContain('href="https://example.com/partner"');
    expect(markup).not.toContain("Group label");
  });

  it("contains no map embed or Staff Login", () => {
    expect(markup).not.toContain("<iframe");
    expect(markup).not.toContain("Staff Login");
  });

  it("falls back to a real company-name copyright", () => {
    expect(markup).toContain(
      `© ${new Date().getUTCFullYear()} Midroc. All rights reserved.`,
    );
  });

  it("uses the API copyright text when present", () => {
    const customMarkup = renderToStaticMarkup(
      <FooterView
        siteProfile={{ ...siteProfile, copyright_text: "© 2024 Midroc Group" }}
        navigationItems={navigationItems}
        office={office}
      />,
    );

    expect(customMarkup).toContain("© 2024 Midroc Group");
    expect(customMarkup).not.toContain("All rights reserved.");
  });

  it("degrades honestly when the office read fails", () => {
    const missingOfficeMarkup = renderToStaticMarkup(
      <FooterView
        siteProfile={siteProfile}
        navigationItems={navigationItems}
        office={null}
      />,
    );

    expect(missingOfficeMarkup).toContain("Office location unavailable.");
    expect(missingOfficeMarkup).not.toContain("Get in Touch");
    expect(missingOfficeMarkup).not.toContain("tel:");
  });

  it("omits Quick Links when navigation is unavailable", () => {
    const missingNavigationMarkup = renderToStaticMarkup(
      <FooterView
        siteProfile={siteProfile}
        navigationItems={null}
        office={office}
      />,
    );

    expect(missingNavigationMarkup).not.toContain("Quick Links");
  });
});

describe("resolveChannelTarget", () => {
  function channel(overrides: Partial<ContactChannel>): ContactChannel {
    return {
      channel_type: "PHONE",
      label: "Phone",
      value: "+251 11 123 4567",
      display_order: 1,
      ...overrides,
    };
  }

  it("normalizes phone and fax numbers to tel links", () => {
    expect(resolveChannelTarget(channel({}))).toEqual({
      href: "tel:+251111234567",
      external: false,
    });
    expect(
      resolveChannelTarget(channel({ channel_type: "FAX", value: "011 123 4567" })),
    ).toEqual({ href: "tel:0111234567", external: false });
  });

  it("accepts valid email addresses only", () => {
    expect(
      resolveChannelTarget(
        channel({ channel_type: "EMAIL", value: "info@midroc.example" }),
      ),
    ).toEqual({ href: "mailto:info@midroc.example", external: false });
    expect(
      resolveChannelTarget(
        channel({ channel_type: "EMAIL", value: "not-an-email" }),
      ),
    ).toBeNull();
  });

  it("links only http(s) websites", () => {
    expect(
      resolveChannelTarget(
        channel({
          channel_type: "WEBSITE",
          value: "https://midroc.example",
        }),
      ),
    ).toEqual({ href: "https://midroc.example", external: true });
    expect(
      resolveChannelTarget(
        channel({
          channel_type: "WEBSITE",
          value: "javascript:alert(1)",
        }),
      ),
    ).toBeNull();
    expect(
      resolveChannelTarget(
        channel({
          channel_type: "WEBSITE",
          value: "www.midroc.example",
        }),
      ),
    ).toBeNull();
  });

  it("returns null for empty values", () => {
    expect(resolveChannelTarget(channel({ value: "   " }))).toBeNull();
  });
});
