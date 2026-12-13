// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element */

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { HeroSlide } from "@/lib/api/types";

import { HeroSlider } from "./HeroSlider";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    preload,
  }: {
    src: string;
    alt: string;
    preload?: boolean;
  }) => <img src={src} alt={alt} data-preload={preload ? "true" : undefined} />,
}));

const slides: HeroSlide[] = [
  {
    id: 1,
    heading: "First slide",
    subheading: "First subheading",
    image: "http://127.0.0.1:8000/media/first.jpg",
    image_alt: "First image",
    button_label: "Discover",
    button_url: "/pages/about-us",
  },
  {
    id: 2,
    heading: "Second slide",
    subheading: "Second subheading",
    image: "http://127.0.0.1:8000/media/second.jpg",
    image_alt: "Second image",
    button_label: "Explore",
    button_url: "/projects",
  },
];

let container: HTMLDivElement;
let root: Root;

async function renderHero(heroSlides: HeroSlide[]) {
  await act(async () => {
    root.render(<HeroSlider slides={heroSlides} siteProfile={null} />);
  });
}

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
});

describe("hero interaction", () => {
  it("renders the active slide content without removed carousel controls", async () => {
    await renderHero(slides);

    expect(container.textContent).toContain("First slide");
    expect(container.textContent).toContain("First subheading");
    expect(container.textContent).not.toContain("Second slide");
    expect(document.querySelector('button[aria-label="Next slide"]')).toBeNull();
    expect(document.querySelector('button[aria-label="Previous slide"]')).toBeNull();
    expect(document.querySelector('button[aria-label="Go to slide 2"]')).toBeNull();
  });

  it("renders the active API CTA destination and Explore Midroc action", async () => {
    await renderHero(slides);

    expect(container.querySelector('a[href="/pages/about-us"]')?.textContent).toContain("Discover");
    expect(container.querySelectorAll('a[href="/pages/about-us"]').length).toBeGreaterThanOrEqual(1);
    expect(container.textContent).toContain("Explore Midroc");
    expect(container.querySelector('a[href="/projects"]')).toBeNull();
  });

  it("keeps hero text wrapper present for timed fade behavior", async () => {
    await renderHero(slides);

    const wrapper = container.querySelector(".duration-1000.ease-out");
    expect(wrapper).not.toBeNull();
    expect(wrapper?.className).toContain("opacity-100");
  });
});
