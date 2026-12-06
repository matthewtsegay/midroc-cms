// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element */

import { act, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { HeroSlide } from "@/lib/api/types";

import { HeroSlider } from "./HeroSlider";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    onClick,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    onClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
  }) => (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    >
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

function getButton(label: string): HTMLButtonElement {
  const button = document.querySelector(`button[aria-label="${label}"]`);

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`Button "${label}" was not found.`);
  }

  return button;
}

async function renderHero(heroSlides: HeroSlide[]) {
  await act(async () => {
    root.render(<HeroSlider slides={heroSlides} siteProfile={null} />);
  });
}

async function click(button: HTMLButtonElement) {
  await act(async () => {
    button.click();
  });
}

beforeAll(() => {
  (
    globalThis as typeof globalThis & {
      IS_REACT_ACT_ENVIRONMENT?: boolean;
    }
  ).IS_REACT_ACT_ENVIRONMENT = true;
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

describe("hero carousel interaction", () => {
  it("moves forward and backward through the API slides", async () => {
    await renderHero(slides);

    expect(container.textContent).toContain("First slide");
    expect(container.textContent).not.toContain("Second slide");

    await click(getButton("Next slide"));

    expect(container.textContent).toContain("Second slide");
    expect(container.textContent).not.toContain("First slide");
    expect(container.textContent).toContain("Slide 2 of 2: Second slide");

    await click(getButton("Previous slide"));

    expect(container.textContent).toContain("First slide");
    expect(container.textContent).not.toContain("Second slide");
  });

  it("supports direct slide selection through the indicators", async () => {
    await renderHero(slides);

    await click(getButton("Go to slide 2"));

    expect(container.textContent).toContain("Second slide");
    expect(getButton("Go to slide 2").getAttribute("aria-current")).toBe("true");
    expect(getButton("Go to slide 1").getAttribute("aria-current")).toBeNull();

    await click(getButton("Go to slide 1"));

    expect(container.textContent).toContain("First slide");
    expect(getButton("Go to slide 1").getAttribute("aria-current")).toBe("true");
  });

  it("renders only the active API CTA destination", async () => {
    await renderHero(slides);

    expect(container.querySelector('a[href="/pages/about-us"]')).not.toBeNull();
    expect(container.querySelector('a[href="/projects"]')).toBeNull();

    await click(getButton("Next slide"));

    expect(container.querySelector('a[href="/projects"]')).not.toBeNull();
    expect(container.querySelector('a[href="/pages/about-us"]')).toBeNull();
  });

  it("does not render carousel controls for a single slide", async () => {
    await renderHero([slides[0]]);

    expect(document.querySelector('button[aria-label="Next slide"]')).toBeNull();
    expect(document.querySelector('button[aria-label="Previous slide"]')).toBeNull();
    expect(document.querySelector('button[aria-label="Go to slide 2"]')).toBeNull();
    expect(container.textContent).toContain("First slide");
  });
});
