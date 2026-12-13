import Image from "next/image";
import Link from "next/link";

import type { SisterCompanyList } from "@/lib/api/types";

function companyInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "M";
}

/** Sister company card linking to its API-backed detail page. */
export function SisterCompanyCard({
  company,
}: {
  company: SisterCompanyList;
}) {
  const slug = company.slug.trim();
  const href = slug
    ? `/sister-companies/${encodeURIComponent(slug)}`
    : null;
  const description = company.description.trim();

  const content = (
    <article className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-line/60 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/9] bg-brand-primary-soft">
        {company.logo ? (
          <Image
            src={company.logo}
            alt={`${company.name} logo`}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-8"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(201,162,39,0.22),transparent_55%),linear-gradient(135deg,#e7efec_0%,#dbe8e3_100%)]"
          >
            <span className="select-none text-6xl font-bold tracking-tight text-brand-gold/30">
              {companyInitial(company.name)}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h2 className="text-xl font-semibold leading-snug tracking-tight text-brand-dark transition-colors duration-200 group-hover:text-brand-primary">
          {company.name}
        </h2>
        {description ? (
          <p className="mt-3 line-clamp-3 text-sm leading-7 text-ink-muted">
            {company.description}
          </p>
        ) : null}
        {href ? (
          <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-brand-primary transition-colors duration-200 group-hover:text-brand-primary-hover">
            View company
            <span aria-hidden="true" className="text-base leading-none">
              â†’
            </span>
          </span>
        ) : null}
      </div>
    </article>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label={`View ${company.name}`}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {content}
    </Link>
  );
}

