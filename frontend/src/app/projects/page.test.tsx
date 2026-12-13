import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <span data-image-src={src} data-image-alt={alt} />,
}));

import ProjectsPage from "./page";

async function renderPage(params: Record<string, string | string[] | undefined> = {}) {
  const element = await ProjectsPage({ searchParams: Promise.resolve(params) });
  return renderToStaticMarkup(element);
}

describe("projects listing route", () => {
  it("renders curated portfolio with only the 6 sub-nav tabs and read more links", async () => {
    const markup = await renderPage();
    expect(markup).toContain("Our Projects");
    for (const tab of ["All", "Ongoing", "Completed", "Road", "Building", "Infrastructure"]) {
      expect(markup).toContain(`>${tab}<`);
    }
    expect(markup).not.toContain("Planned");
    expect(markup).not.toContain("Suspended");
    expect(markup).not.toContain("Apply dates");
    expect(markup).toContain("Read more");
    expect(markup).toContain('href="/projects/sheraton-addis-hotel-project"');
  });

  it("includes all required flagship and active project names including Amharic titles", async () => {
    const markup = await renderPage();
    const names = [
      "Sheraton Addis Hotel Project",
      "African Union Conference Center and Office Complex Project (AU)",
      "UNECA Conference Hall and Office Complex Building Project",
      "AfDB (African Development Bank) Project",
      "EEPCo (Ethiopian Electric Power Corporation) Project (Elala Geda)",
      "Midroc Gold Mine Project",
      "Meles Zenawi Leadership Academy Project",
      "Michew military camp project",
      "Wolkait Sugar Factory project",
      "Arba Minch Airport Project",
      "Jinka Mender Project",
      "Bahir Dar Stadium Project",
      "Hawasa Stadium Project",
      "Bele - Bure/Gumer Rural Road Project",
      "Arbaminch - Jinka Road Project",
      "Gambela Military Camp Project",
      "Nekemte Military Camp Project",
      "Asaita Stadium Project",
      "Azezo Metema Road Project",
      "Addis Zemen Airport",
      "Assayita Mesjid Project",
      "Ethiopian Construction Works Corporation (ECWC) Project",
      "Bonga Airstrip Runway (Bonga Airstrip Light Aircraft Landing Site)",
      "????? ????",
      "??? ?? ?????",
      "??? ????? ?????",
      "?? ???",
      "???? ??? ????",
      "??? ??? ?????? ????",
    ];
    for (const name of names) expect(markup).toContain(name);
  });

  it("filters by the supported tabs", async () => {
    const ongoing = await renderPage({ filter: "ongoing" });
    expect(ongoing).toContain("Asaita Stadium Project");
    expect(ongoing).not.toContain("Sheraton Addis Hotel Project");

    const road = await renderPage({ filter: "road" });
    expect(road).toContain("Azezo Metema Road Project");
    expect(road).toContain("Arbaminch - Jinka Road Project");
    expect(road).not.toContain("Sheraton Addis Hotel Project");
  });
});
