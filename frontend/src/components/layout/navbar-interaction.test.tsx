// @vitest-environment jsdom

import { act, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { NavigationItem } from "@/lib/api/types";

import { Navbar } from "./Navbar";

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

const items: NavigationItem[] = [
  {
    title: "Home",
    link_type: "INTERNAL",
    href: "/",
    open_new_tab: false,
    display_order: 1,
    children: [],
  },
  {
    title: "Who We Are",
    link_type: "NONE",
    href: null,
    open_new_tab: false,
    display_order: 2,
    children: [
      {
        title: "About Us",
        link_type: "INTERNAL",
        href: "/pages/about-us",
        open_new_tab: false,
        display_order: 1,
        children: [],
      },
    ],
  },
  {
    title: "Our Projects",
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
            children: [],
          },
        ],
      },
      {
        title: "Completed",
        link_type: "INTERNAL",
        href: "/projects?status=COMPLETED",
        open_new_tab: false,
        display_order: 2,
        children: [
          {
            title: "Completed Project Categories",
            link_type: "INTERNAL",
            href: "/projects?status=COMPLETED&category=all",
            open_new_tab: false,
            display_order: 1,
            children: [],
          },
        ],
      },
    ],
  },
];

let container: HTMLDivElement;
let root: Root;

function getButton(label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll("button")).find(
    (item) => item.textContent?.includes(label),
  );

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`Button "${label}" was not found.`);
  }

  return button;
}

function panelFor(button: HTMLButtonElement): HTMLElement {
  const panel = button.closest("li")?.querySelector<HTMLElement>("[data-nav-panel]");
  if (!panel) {
    throw new Error("Dropdown panel was not found.");
  }
  return panel;
}

async function renderNavbar() {
  await act(async () => {
    root.render(<Navbar items={items} />);
  });
}

async function click(button: HTMLButtonElement) {
  await act(async () => {
    button.click();
  });
}

async function hover(element: HTMLElement) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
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

describe("desktop navbar interaction", () => {
  it("opens a dropdown on hover and exposes the gold active state", async () => {
    await renderNavbar();

    const trigger = getButton("Our Projects");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await hover(trigger);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.className).toContain("text-[#D9A826]");
    expect(trigger.className).toContain("after:scale-x-100");
    expect(trigger.className).not.toContain("bg-brand-gold");
    expect(panelFor(trigger).className).not.toContain("invisible");
  });

  it("toggles parents on click without navigating", async () => {
    await renderNavbar();

    const trigger = getButton("Our Projects");
    expect(container.querySelector('a[href="/projects"]')).toBeNull();

    await click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens from a pointer click without a hover first", async () => {
    await renderNavbar();

    const trigger = getButton("Our Projects");

    await act(async () => {
      trigger.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      trigger.focus();
      trigger.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      trigger.click();
    });

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("opens nested submenus beside the parent item and navigates from leaf links", async () => {
    await renderNavbar();

    const projects = getButton("Our Projects");
    await click(projects);

    const onGoing = getButton("On Going");
    await click(onGoing);

    expect(onGoing.getAttribute("aria-expanded")).toBe("true");
    const nestedPanel = panelFor(onGoing);
    expect(nestedPanel.className).toContain("left-full");
    expect(nestedPanel.className).toContain("z-[70]");

    const leaf = container.querySelector<HTMLAnchorElement>(
      'a[href="/projects?category=roads"]',
    );
    expect(leaf).not.toBeNull();

    await act(async () => {
      leaf?.click();
    });

    expect(projects.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens on keyboard focus and closes with Escape", async () => {
    await renderNavbar();

    const trigger = getButton("Our Projects");

    await act(async () => {
      trigger.focus();
    });

    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await act(async () => {
      trigger.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });

    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });

  it("styles the active dropdown row as a gold-amber pill with a dot", async () => {
    await renderNavbar();

    const projects = getButton("Our Projects");
    await click(projects);

    const onGoing = getButton("On Going");
    const completedRow = getButton("Completed").closest("li");

    expect(completedRow?.className).toContain("border-[#E8E2D5]");

    await hover(onGoing);

    expect(onGoing.className).toContain("bg-[#F6E7BF]");
    expect(onGoing.className).toContain("text-[#8A5A00]");
    // Dividers stay low-contrast; only the row pill turns gold.
    expect(completedRow?.className).toContain("border-[#E8E2D5]");
    expect(completedRow?.className).not.toContain("border-t-[#D9A826]");

    const road = container.querySelector<HTMLAnchorElement>(
      'a[href="/projects?category=roads"]',
    );
    expect(road).not.toBeNull();

    await hover(road as HTMLAnchorElement);

    expect(road?.className).toContain("bg-[#F6E7BF]");
    expect(road?.className).toContain("text-[#8A5A00]");
    const dot = road?.querySelector("[data-nav-active-dot]");
    expect(dot?.className).toContain("opacity-100");
  });

  it("closes the dropdown when clicking outside", async () => {
    await renderNavbar();

    const trigger = getButton("Our Projects");
    await click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await act(async () => {
      document.body.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true }),
      );
    });

    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});
