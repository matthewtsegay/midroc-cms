// @vitest-environment jsdom

import { act, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { NavigationItem } from "@/lib/api/types";

import { MobileMenu } from "./MobileMenu";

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
    link_type: "INTERNAL",
    href: "/pages/about-us",
    open_new_tab: false,
    display_order: 2,
    children: [
      {
        title: "Our Vision & Mission",
        link_type: "INTERNAL",
        href: "/our-vision-mission",
        open_new_tab: false,
        display_order: 1,
        children: [],
      },
      {
        title: "Our Projects",
        link_type: "INTERNAL",
        href: "/projects",
        open_new_tab: false,
        display_order: 2,
        children: [
          {
            title: "Road Projects",
            link_type: "INTERNAL",
            href: "/road-projects",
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
  const button = Array.from(document.querySelectorAll("button")).find((item) =>
    item.textContent?.includes(label),
  );

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`Button "${label}" was not found.`);
  }

  return button;
}

async function renderMenu() {
  await act(async () => {
    root.render(<MobileMenu items={items} />);
  });
}

beforeAll(() => {
  (
    globalThis as typeof globalThis & {
      IS_REACT_ACT_ENVIRONMENT?: boolean;
    }
  ).IS_REACT_ACT_ENVIRONMENT = true;

  if (typeof HTMLDialogElement !== "undefined") {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
        this.open = true;
      };
    }

    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
        this.open = false;
        this.dispatchEvent(new Event("close"));
      };
    }
  }

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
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
  document.body.style.overflow = "";
});

describe("mobile navigation interaction", () => {
  it("opens, moves focus, locks scroll, and closes from the close control", async () => {
    await renderMenu();

    const trigger = getButton("Open main menu");
    const dialog = document.getElementById("mobile-menu") as HTMLDialogElement;

    expect(dialog.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      trigger.click();
    });

    expect(dialog.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.style.overflow).toBe("hidden");

    const closeButton = getButton("Close menu");
    expect(document.activeElement).toBe(closeButton);

    await act(async () => {
      closeButton.click();
    });

    expect(dialog.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.body.style.overflow).toBe("");
  });

  it("expands nested groups and closes after choosing a destination", async () => {
    await renderMenu();

    await act(async () => {
      getButton("Open main menu").click();
    });

    const dialog = document.getElementById("mobile-menu") as HTMLDialogElement;
    const summary = dialog.querySelector(
      'summary[aria-label="Toggle Who We Are submenu"]',
    );
    const details = summary?.closest("details");

    expect(summary).not.toBeNull();
    expect(details?.open).toBe(false);

    await act(async () => {
      (summary as HTMLElement).click();
    });

    expect(details?.open).toBe(true);
    expect(dialog.textContent).toContain("Our Vision & Mission");

    const childLink = dialog.querySelector(
      'a[href="/our-vision-mission"]',
    );

    expect(childLink).not.toBeNull();

    await act(async () => {
      (childLink as HTMLAnchorElement).click();
    });

    expect(dialog.open).toBe(false);
  });

  it("closes on Escape and keeps disclosure controls in the tab order", async () => {
    await renderMenu();

    await act(async () => {
      getButton("Open main menu").click();
    });

    const dialog = document.getElementById("mobile-menu") as HTMLDialogElement;
    const summary = dialog.querySelector(
      'summary[aria-label="Toggle Who We Are submenu"]',
    ) as HTMLElement;

    expect(summary.tabIndex).toBeGreaterThanOrEqual(0);

    await act(async () => {
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });

    expect(dialog.open).toBe(false);
  });

  it("keeps the drawer and all menu rows free of horizontal overflow", async () => {
    await renderMenu();

    await act(async () => {
      getButton("Open main menu").click();
    });

    const drawer = document.querySelector("#mobile-menu > div");

    expect(drawer?.className).toContain("overflow-x-hidden");
    expect(drawer?.className).toContain("w-[min(24rem,90vw)]");

    for (const link of Array.from(
      document.querySelectorAll("#mobile-menu a"),
    )) {
      expect(link.className).toContain("break-words");
    }
  });
});
