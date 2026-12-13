import Link from "next/link";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export type PageHeaderProps = {
  /** Current page title. */
  title: string;
  /** Optional supporting description shown below the title. */
  subtitle?: string | null;
  /** Optional keyword in the title to render with the Midroc bracket highlight. */
  highlightWord?: string | null;
  /** Parent navigation category or breadcrumb label. */
  parentCategory?: string;
  /** Optional breadcrumb trail for detail pages. When provided, renders instead of parentCategory. */
  breadcrumbs?: BreadcrumbItem[];
};

function buildBreadcrumbs({
  title,
  parentCategory,
  breadcrumbs,
}: Pick<PageHeaderProps, "title" | "parentCategory" | "breadcrumbs">): BreadcrumbItem[] {
  const base: BreadcrumbItem[] = [{ label: "Home", href: "/" }];
  if (breadcrumbs && breadcrumbs.length > 0) {
    return [...base, ...breadcrumbs];
  }
  if (parentCategory) {
    return [...base, { label: parentCategory }, { label: title }];
  }
  return [...base, { label: title }];
}

function Breadcrumbs({
  title,
  parentCategory,
  breadcrumbs,
}: Pick<PageHeaderProps, "title" | "parentCategory" | "breadcrumbs">) {
  const items = buildBreadcrumbs({ title, parentCategory, breadcrumbs });

  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-neutral-400 sm:text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isHome = item.href === "/";
          return (
            <li
              key={`${item.label}-${index}`}
              className="flex min-w-0 items-center gap-2"
            >
              {index > 0 ? (
                <span aria-hidden="true" className="text-neutral-300">
                  /
                </span>
              ) : null}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className={`truncate underline-offset-4 transition-colors hover:text-[#143D29] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
                    isHome ? "text-neutral-500" : "text-neutral-400"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={`truncate ${isLast ? "font-medium text-[#143D29]" : "text-neutral-400"}`}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function HighlightedTitle({
  title,
  highlightWord,
}: {
  title: string;
  highlightWord?: string | null;
}) {
  const needle = highlightWord?.trim();
  if (!needle) {
    return <>{title}</>;
  }

  const lowerTitle = title.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const index = lowerTitle.indexOf(lowerNeedle);
  if (index === -1) {
    return <>{title}</>;
  }

  const before = title.slice(0, index);
  const match = title.slice(index, index + needle.length);
  const after = title.slice(index + needle.length);

  return (
    <>
      {before}
      <span className="inline-block rounded-l-2xl border-2 border-r-0 border-[#D9A826] px-3.5 py-0.5 text-[#0C1511]">
        {match}
      </span>
      {after}
    </>
  );
}

/**
 * Centered, editorial inner-page header.
 * Renders a pure white surface with breadcrumb, display title (optional
 * bracket-highlighted keyword), and supporting subtitle.
 */
export function PageHeader({
  title,
  subtitle,
  highlightWord,
  parentCategory,
  breadcrumbs,
}: PageHeaderProps) {
  const cleanSubtitle = subtitle?.trim();

  return (
    <header className="border-b border-neutral-200/80 bg-white">
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-36 text-center sm:px-6 sm:pb-20 sm:pt-44">
        <Breadcrumbs
          title={title}
          parentCategory={parentCategory}
          breadcrumbs={breadcrumbs}
        />
        <h1 className="text-balance text-3xl font-extrabold leading-[1.12] tracking-[-0.025em] text-[#0C1511] sm:text-5xl lg:text-[54px]">
          <HighlightedTitle title={title} highlightWord={highlightWord} />
        </h1>
        {cleanSubtitle ? (
          <p className="mx-auto mt-5 max-w-2xl text-base font-normal leading-relaxed text-[#4B5550] sm:text-lg">
            {cleanSubtitle}
          </p>
        ) : null}
      </div>
    </header>
  );
}
