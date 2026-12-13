import Link from "next/link";

type ListPaginationProps = {
  /** Accessible name for the pagination navigation landmark. */
  label: string;
  page: number;
  pageSize: number;
  count: number;
  hasPrevious: boolean;
  hasNext: boolean;
  hrefForPage: (page: number) => string;
};

/** Shared previous/next pagination for CMS-backed listing routes. */
export function ListPagination({
  label,
  page,
  pageSize,
  count,
  hasPrevious,
  hasNext,
  hrefForPage,
}: ListPaginationProps) {
  const totalPages = Math.ceil(count / pageSize);

  return (
    <nav
      aria-label={label}
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
    >
      <span aria-current="page" className="text-sm text-ink-muted">
        Page {page}
        {totalPages > 0 ? ` of ${totalPages}` : ""}
      </span>
      <div className="flex gap-3">
        {hasPrevious ? (
          <Link
            href={hrefForPage(page - 1)}
            className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-dark transition-colors hover:border-brand-primary/30 hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 items-center rounded-xl border border-line/70 px-4 py-2 text-sm font-semibold text-ink-muted"
          >
            Previous
          </span>
        )}
        {hasNext ? (
          <Link
            href={hrefForPage(page + 1)}
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Next
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 items-center rounded-xl border border-line/70 px-4 py-2 text-sm font-semibold text-ink-muted"
          >
            Next
          </span>
        )}
      </div>
    </nav>
  );
}

