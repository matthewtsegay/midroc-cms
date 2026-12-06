import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { OfficeLocation } from "@/lib/api/types";

const mocks = vi.hoisted(() => ({
  getAllOfficeLocations: vi.fn(),
}));

vi.mock("@/lib/api/contact", () => ({
  getAllOfficeLocations: mocks.getAllOfficeLocations,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import ContactPage from "./page";

const offices: OfficeLocation[] = [
  {
    name: "Corporate Office",
    address: "Main Road\nBole",
    city: "Addis Ababa",
    country: "Ethiopia",
    map_embed_url: "https://maps.example.test/embed",
    latitude: "9.000000",
    longitude: "38.000000",
    is_primary: true,
    channels: [
      {
        channel_type: "PHONE",
        label: "Main line",
        value: "+251 11 123 4567",
        display_order: 1,
      },
      {
        channel_type: "EMAIL",
        label: "Email",
        value: "info@example.test",
        display_order: 2,
      },
    ],
  },
  {
    name: "Regional Office",
    address: "",
    city: "Bahir Dar",
    country: "Ethiopia",
    map_embed_url: "",
    latitude: null,
    longitude: null,
    is_primary: false,
    channels: [],
  },
];

describe("contact page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders every office and only the supplied safe public channels", async () => {
    mocks.getAllOfficeLocations.mockResolvedValue(offices);
    const markup = renderToStaticMarkup(await ContactPage());

    expect(markup).toContain("<h1");
    expect(markup).toContain("Contact");
    expect(markup).toContain("Corporate Office");
    expect(markup).toContain("Main Road");
    expect(markup).toContain("Addis Ababa, Ethiopia");
    expect(markup).toContain("Regional Office");
    expect(markup).toContain("Bahir Dar, Ethiopia");
    expect(markup).toContain('href="tel:+251111234567"');
    expect(markup).toContain('href="mailto:info@example.test"');
    expect(markup).not.toContain("maps.example.test");
    expect(markup).not.toContain("<iframe");
    expect(markup).not.toContain("<form");
    expect(mocks.getAllOfficeLocations).toHaveBeenCalledTimes(1);
  });

  it("shows a truthful empty state when no offices are available", async () => {
    mocks.getAllOfficeLocations.mockResolvedValue([]);
    const markup = renderToStaticMarkup(await ContactPage());

    expect(markup).toContain("No office locations are available.");
    expect(markup).not.toContain("<address");
    expect(markup).not.toContain("<form");
  });
});
