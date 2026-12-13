import type { ReactNode } from "react";

import { PageHeader } from "./PageHeader";

export type { BreadcrumbItem } from "./PageHeader";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type InnerPageLayoutProps = {
  /** Current page title shown in the centered page header. */
  title: string;
  /** Optional supporting description shown below the title. */
  subtitle?: string | null;
  /** Optional keyword in the title to render with the Midroc bracket highlight. */
  highlightWord?: string | null;
  /** Parent navigation category or breadcrumb label. */
  parentCategory?: string;
  /** Optional breadcrumb trail for detail pages. When provided, renders instead of parentCategory. */
  breadcrumbs?: BreadcrumbItem[];
  /**
   * Legacy banner image prop preserved for compatibility with existing callers.
   * The centered editorial header intentionally does not render banner images.
   */
  bannerImage?: string | null;
  /** Page-specific content. */
  children: ReactNode;
  /** Extra class names for the content wrapper (e.g. to remove default padding). */
  contentClassName?: string;
  /** When false, removes the default vertical content padding. */
  padded?: boolean;
};

/**
 * Shared layout for inner/public pages.
 * Renders a centered, editorial white page header and a consistent soft off-white
 * content canvas. The homepage, navbar, and footer remain outside this component.
 */
export function InnerPageLayout({
  title,
  subtitle,
  highlightWord,
  parentCategory,
  breadcrumbs,
  children,
  contentClassName = "",
  padded = true,
}: InnerPageLayoutProps) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <PageHeader
        title={title}
        subtitle={subtitle}
        highlightWord={highlightWord}
        parentCategory={parentCategory}
        breadcrumbs={breadcrumbs}
      />

      {/* Main content area */}
      <div
        className={`relative flex-1 overflow-hidden bg-[#F8F9F7] ${padded ? "py-12 sm:py-16" : ""} ${contentClassName}`.trim()}
      >
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
