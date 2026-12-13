// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScrollRevealList } from "./ScrollRevealList";
import { revealItemClassName, revealItemStyle } from "./scroll-reveal";

type ObserverRecord = {
  callback: IntersectionObserverCallback;
  disconnected: boolean;
  observed: Element[];
  options?: IntersectionObserverInit;
};

let observerRecord: ObserverRecord | null = null;

function installIntersectionObserver() {
  class MockIntersectionObserver {
    private readonly record: ObserverRecord;

    constructor(
      callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) {
      this.record = { callback, disconnected: false, observed: [], options };
      observerRecord = this.record;
    }

    observe(element: Element) {
      this.record.observed.push(element);
    }

    unobserve() {}

    disconnect() {
      this.record.disconnected = true;
    }

    takeRecords() {
      return [];
    }
  }

  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
  return () => {
    delete (globalThis as { IntersectionObserver?: unknown })
      .IntersectionObserver;
  };
}

function installMatchMedia(reducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reducedMotion && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn().mockReturnValue(false),
  })) as unknown as typeof window.matchMedia;
}

let container: HTMLDivElement;
let root: Root;

function renderList() {
  act(() => {
    root.render(
      <ScrollRevealList role="list" className="grid" staggerMs={120}>
        <li data-revealed="true" className={revealItemClassName}>
          One
        </li>
        <li data-revealed="true" className={revealItemClassName}>
          Two
        </li>
      </ScrollRevealList>,
    );
  });
}

function revealedValues() {
  return Array.from(container.querySelectorAll("li")).map(
    (item) => (item as HTMLElement).dataset.revealed,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  observerRecord = null;
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  delete (globalThis as { IntersectionObserver?: unknown })
    .IntersectionObserver;
});

describe("ScrollRevealList", () => {
  it("renders cards visible before client enhancement", () => {
    const markup = renderToStaticMarkup(
      <ScrollRevealList role="list" className="grid">
        <li data-revealed="true">One</li>
      </ScrollRevealList>,
    );

    expect(markup).toContain('data-revealed="true"');
    expect(markup).toContain("--reveal-y:45px");
  });

  it("reveals cards once when the list enters the viewport", () => {
    installMatchMedia(false);
    const removeObserver = installIntersectionObserver();
    renderList();

    const list = container.querySelector("ul");
    expect(list).not.toBeNull();
    expect(observerRecord?.observed).toContain(list);
    expect(revealedValues()).toEqual(["false", "false"]);

    act(() => {
      observerRecord?.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        observerRecord as unknown as IntersectionObserver,
      );
    });

    expect(observerRecord?.disconnected).toBe(true);
    expect(revealedValues()).toEqual(["false", "false"]);

    act(() => vi.advanceTimersByTime(0));
    expect(revealedValues()).toEqual(["true", "false"]);

    act(() => vi.advanceTimersByTime(120));
    expect(revealedValues()).toEqual(["true", "true"]);

    act(() => vi.advanceTimersByTime(2_000));
    expect(revealedValues()).toEqual(["true", "true"]);
    removeObserver();
  });

  it("skips movement when the user prefers reduced motion", () => {
    installMatchMedia(true);
    const removeObserver = installIntersectionObserver();
    renderList();

    expect(revealedValues()).toEqual(["true", "true"]);
    expect(observerRecord).toBeNull();
    removeObserver();
  });

  it("skips movement when IntersectionObserver is unavailable", () => {
    installMatchMedia(false);
    renderList();

    expect(revealedValues()).toEqual(["true", "true"]);
  });

  it("passes custom threshold and root margin options to the observer", () => {
    installMatchMedia(false);
    const removeObserver = installIntersectionObserver();

    act(() => {
      root.render(
        <ScrollRevealList
          role="list"
          className="grid"
          threshold={0.2}
          rootMargin="0px"
        >
          <li data-revealed="true" className={revealItemClassName}>
            One
          </li>
        </ScrollRevealList>,
      );
    });

    expect(observerRecord?.options).toEqual({
      threshold: 0.2,
      rootMargin: "0px",
    });
    removeObserver();
  });

  it("defines a fade and upward transition with a stagger delay", () => {
    expect(revealItemClassName).toContain("transition-[opacity,translate]");
    expect(revealItemClassName).toContain("data-[revealed=false]:opacity-0");
    expect(revealItemClassName).toContain(
      "data-[revealed=false]:translate-y-(--reveal-y)",
    );
    expect(revealItemClassName).toContain("motion-reduce:!transition-none");
    expect(revealItemStyle(2, 120, 600)).toEqual({
      transitionDuration: "600ms",
      transitionDelay: "240ms",
    });
  });
});
