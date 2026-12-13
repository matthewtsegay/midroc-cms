// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
}));

vi.mock("./SiteHeaderView", () => ({
  SiteHeaderView: ({
    transparent,
    scrolled,
    isHome,
  }: {
    transparent?: boolean;
    scrolled?: boolean;
    isHome?: boolean;
  }) => (
    <div
      data-testid="header-view"
      data-transparent={String(Boolean(transparent))}
      data-scrolled={String(Boolean(scrolled))}
      data-home={String(Boolean(isHome))}
    />
  ),
}));

import { SiteHeaderShell } from "./SiteHeaderShell";

let container: HTMLDivElement;
let root: Root;
let currentScrollY = 0;

function getView(): HTMLElement {
  const view = container.querySelector<HTMLElement>('[data-testid="header-view"]');
  if (!view) {
    throw new Error("Header view was not found.");
  }
  return view;
}

async function renderShell() {
  await act(async () => {
    root.render(<SiteHeaderShell siteProfile={null} items={[]} />);
  });
}

async function scrollTo(value: number) {
  currentScrollY = value;
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    // Let the queued animation frame callback run before asserting.
    await Promise.resolve();
  });
}

beforeAll(() => {
  (
    globalThis as typeof globalThis & {
      IS_REACT_ACT_ENVIRONMENT?: boolean;
    }
  ).IS_REACT_ACT_ENVIRONMENT = true;

  // Flush scroll updates on the next microtask so the assertions do not depend
  // on requestAnimationFrame timing in jsdom.
  window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    queueMicrotask(() => callback(0));
    return 1;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = (() => {}) as typeof window.cancelAnimationFrame;
});

beforeEach(() => {
  route.pathname = "/";
  currentScrollY = 0;
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    get: () => currentScrollY,
  });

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

describe("site header route and scroll behavior", () => {
  it("keeps the homepage transparent and overlaying the hero at the top", async () => {
    await renderShell();

    const view = getView();

    expect(view.dataset.transparent).toBe("true");
    expect(view.dataset.scrolled).toBe("false");
    expect(view.dataset.home).toBe("true");
    expect(container.querySelector("[data-header-spacer]")).toBeNull();
  });

  it("solidifies the homepage header after the original scroll threshold", async () => {
    await renderShell();

    await scrollTo(48);
    expect(getView().dataset.scrolled).toBe("false");
    expect(getView().dataset.transparent).toBe("true");

    await scrollTo(49);
    expect(getView().dataset.scrolled).toBe("true");
    expect(getView().dataset.transparent).toBe("false");
  });

  it("renders inner pages as a white navbar with the utility strip and page offset", async () => {
    route.pathname = "/about-us";

    await renderShell();

    const view = getView();

    expect(view.dataset.transparent).toBe("false");
    expect(view.dataset.scrolled).toBe("false");
    expect(view.dataset.home).toBe("false");
    expect(container.querySelector("[data-header-spacer]")).not.toBeNull();
  });

  it("reveals the inner-page divider only after scrolling past 10px", async () => {
    route.pathname = "/projects";

    await renderShell();

    await scrollTo(10);
    expect(getView().dataset.scrolled).toBe("false");

    await scrollTo(11);
    expect(getView().dataset.scrolled).toBe("true");

    await scrollTo(0);
    expect(getView().dataset.scrolled).toBe("false");
  });
});
