import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { getPrimaryOfficeLocation } from "@/lib/api/contact";
import { getHomePage } from "@/lib/api/home";
import { getMainNavigation } from "@/lib/api/navigation";
import type {
  ContactChannel,
  NavigationItem,
  OfficeLocation,
  SiteProfile,
} from "@/lib/api/types";

import { Container } from "@/components/ui/Container";
import { resolveNavigationTarget } from "./navigation-links";

const FOOTER_LINK_CLASSES =
  "rounded-sm text-sm text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-footer-main";
const FOOTER_CARD_LINK_CLASSES =
  "rounded-sm text-sm text-white/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-footer-card";

export type ChannelTarget = {
  href: string;
  external: boolean;
};

/**
 * Resolve a public contact channel to a safe link. Only `tel:`, `mailto:`, and
 * `http(s):` destinations are produced; unsafe or incomplete values stay text.
 */
export function resolveChannelTarget(
  channel: ContactChannel,
): ChannelTarget | null {
  const value = channel.value.trim();
  if (!value) {
    return null;
  }

  switch (channel.channel_type) {
    case "PHONE":
    case "FAX": {
      const number = value.replace(/[^\d+]/g, "");
      return number ? { href: `tel:${number}`, external: false } : null;
    }
    case "EMAIL":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? { href: `mailto:${value}`, external: false }
        : null;
    case "WEBSITE":
      return /^https?:\/\//i.test(value)
        ? { href: value, external: true }
        : null;
    default:
      return null;
  }
}

function FooterColumn({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
        {title}
      </h2>
      {children}
    </div>
  );
}

export type FooterViewProps = {
  siteProfile: SiteProfile | null;
  /** `null` means the navigation read failed; an empty array means no items. */
  navigationItems: NavigationItem[] | null;
  office: OfficeLocation | null;
};

/** Server-rendered footer presentation used by the footer and markup tests. */
export function FooterView({
  siteProfile,
  navigationItems,
  office,
}: FooterViewProps) {
  const companyName = siteProfile?.company_name.trim() || "Midroc";
  const tagline = siteProfile?.tagline.trim() ?? "";
  const description = siteProfile?.short_description.trim() ?? "";
  const logo = siteProfile?.logo?.trim() ?? "";

  const quickLinks = (navigationItems ?? []).flatMap((item) => {
    const target = resolveNavigationTarget(item);
    return target ? [{ item, target }] : [];
  });

  const channels = office
    ? [...office.channels].sort(
        (first, second) => first.display_order - second.display_order,
      )
    : [];

  const cityLine = office
    ? [office.city.trim(), office.country.trim()]
        .filter((part) => part.length > 0)
        .join(", ")
    : "";

  const copyright =
    siteProfile?.copyright_text.trim() ||
    `© ${new Date().getUTCFullYear()} ${companyName}. All rights reserved.`;

  return (
    <footer
      id="site-footer"
      className="mt-auto border-t border-white/10 bg-brand-footer-main text-white/75"
    >
      <Container className="py-14 lg:py-16">
        <div className="max-w-xl">
          <Link
            href="/"
            aria-label={`${companyName} home`}
            className="inline-flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-footer-main"
          >
            {logo ? (
              <Image
                src={logo}
                alt={companyName}
                width={180}
                height={44}
                className="h-10 w-auto max-w-[180px] object-contain"
              />
            ) : (
              <span className="text-xl font-semibold tracking-tight text-white">
                {companyName}
              </span>
            )}
          </Link>

          {tagline ? (
            <p className="mt-4 text-sm font-medium text-brand-gold">{tagline}</p>
          ) : null}

          {description ? (
            <p className="mt-3 text-sm leading-6 text-white/65">
              {description}
            </p>
          ) : null}
        </div>

        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.length > 0 ? (
            <FooterColumn title="Quick Links">
              <ul className="mt-4 space-y-2.5">
                {quickLinks.map(({ item, target }, index) => (
                  <li key={`${item.display_order}-${index}`}>
                    {target.external ? (
                      <a
                        href={target.href}
                        target={target.newTab ? "_blank" : undefined}
                        rel={target.newTab ? "noopener noreferrer" : undefined}
                        className={FOOTER_LINK_CLASSES}
                      >
                        {item.title}
                        {target.newTab ? (
                          <span className="sr-only">
                            {" "}
                            (opens in a new tab)
                          </span>
                        ) : null}
                      </a>
                    ) : (
                      <Link href={target.href} className={FOOTER_LINK_CLASSES}>
                        {item.title}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </FooterColumn>
          ) : null}

          <FooterColumn title="Office Location">
            {office ? (
              <address className="mt-4 not-italic">
                <p className="text-sm font-medium text-white">{office.name}</p>
                {office.address.trim() ? (
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/65">
                    {office.address}
                  </p>
                ) : null}
                {cityLine ? (
                  <p className="mt-1 text-sm leading-6 text-white/65">
                    {cityLine}
                  </p>
                ) : null}
              </address>
            ) : (
              <p className="mt-4 text-sm text-white/70">
                Office location unavailable.
              </p>
            )}
          </FooterColumn>

          {channels.length > 0 ? (
            <FooterColumn
              title="Get in Touch"
              className="rounded-2xl bg-brand-footer-card p-6 shadow-sm lg:-my-6"
            >
              <ul className="mt-4 space-y-3">
                {channels.map((channel, index) => {
                  const target = resolveChannelTarget(channel);
                  const label = channel.label.trim();

                  const content = (
                    <>
                      {label ? (
                        <span className="block text-[0.68rem] uppercase tracking-[0.14em] text-white/70">
                          {label}
                        </span>
                      ) : null}
                      <span className="block break-words">{channel.value}</span>
                    </>
                  );

                  return (
                    <li
                      key={`${channel.channel_type}-${channel.display_order}-${index}`}
                    >
                      {target ? (
                        <a
                          href={target.href}
                          className={`block ${FOOTER_CARD_LINK_CLASSES}`}
                        >
                          {content}
                        </a>
                      ) : (
                        <span className="block text-sm text-white/70">
                          {content}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </FooterColumn>
          ) : null}
        </div>
      </Container>

      <div className="border-t border-white/15">
        <Container className="py-5">
          <p className="text-xs text-white/70">{copyright}</p>
        </Container>
      </div>
    </footer>
  );
}

/**
 * Async footer. Reuses the request-memoized homepage and navigation reads and
 * resolves the primary office without inventing a location when the read
 * fails.
 */
export async function Footer() {
  const [homeResult, navigationResult, officeResult] = await Promise.allSettled(
    [getHomePage(), getMainNavigation(), getPrimaryOfficeLocation()],
  );

  return (
    <FooterView
      siteProfile={
        homeResult.status === "fulfilled"
          ? homeResult.value.site_profile
          : null
      }
      navigationItems={
        navigationResult.status === "fulfilled"
          ? navigationResult.value.items
          : null
      }
      office={officeResult.status === "fulfilled" ? officeResult.value : null}
    />
  );
}

/** Height-stable fallback used by the root layout Suspense boundary. */
export function FooterFallback() {
  return (
    <footer aria-hidden="true" className="mt-auto bg-brand-footer-main">
      <Container className="py-14 lg:py-16">
        <div className="max-w-xl space-y-3">
          <div className="h-6 w-36 rounded bg-white/15" />
          <div className="h-4 w-64 rounded bg-white/10" />
          <div className="h-4 w-full max-w-md rounded bg-white/10" />
        </div>
        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((column) => (
            <div key={column} className="space-y-3">
              <div className="h-3 w-24 rounded bg-white/15" />
              <div className="h-4 w-32 rounded bg-white/10" />
              <div className="h-4 w-40 rounded bg-white/10" />
              <div className="h-4 w-28 rounded bg-white/10" />
            </div>
          ))}
        </div>
      </Container>
      <div className="border-t border-white/15">
        <Container className="py-5">
          <div className="h-3 w-56 rounded bg-white/10" />
        </Container>
      </div>
    </footer>
  );
}
