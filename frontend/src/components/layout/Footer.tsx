import Link from "next/link";
import type { ReactNode } from "react";

import { getPrimaryOfficeLocation } from "@/lib/api/contact";
import { getHomePage } from "@/lib/api/home";
import type {
  ContactChannel,
  OfficeLocation,
  SiteProfile,
} from "@/lib/api/types";

import { BrandLogo } from "@/components/shared/BrandLogo";
import { Container } from "@/components/ui/Container";

const FOOTER_LINK_CLASSES =
  "text-sm text-white/85 transition-colors hover:text-[#F2C94C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#143D29]";
const FOOTER_CARD_LINK_CLASSES =
  "text-sm text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2A1D]";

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

/**
 * Resolve a Google Maps embed URL from office location data.
 * Priority:
 * 1. Use map_embed_url directly when it is already a valid Google Maps embed URL.
 * 2. For standard Google Maps URLs, generate an embed URL from backend lat/lng.
 * 3. Fall back to lat/lng when available.
 * 4. Return null when no valid map info is available (caller renders fallback).
 */
export function getMapEmbedUrl(office: OfficeLocation): string | null {
  const embedUrl = office.map_embed_url?.trim() ?? "";
  const latitude = office.latitude?.trim() ?? "";
  const longitude = office.longitude?.trim() ?? "";
  const lat = latitude ? Number.parseFloat(latitude) : Number.NaN;
  const lng = longitude ? Number.parseFloat(longitude) : Number.NaN;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

  if (embedUrl) {
    try {
      const url = new URL(embedUrl);
      const host = url.hostname.toLowerCase();
      const isGoogleMapsHost =
        host === "www.google.com" ||
        host === "google.com" ||
        host === "maps.google.com" ||
        host === "maps.googleapis.com";

      const isEmbedUrl =
        (host === "www.google.com" || host === "google.com") &&
        url.pathname.startsWith("/maps/embed");
      const hasEmbedOutput =
        url.searchParams.get("output")?.toLowerCase() === "embed";

      if (isGoogleMapsHost && (isEmbedUrl || hasEmbedOutput)) {
        return embedUrl;
      }

      // Standard Google Maps URL: generate embed URL from actual backend coordinates.
      const isStandardGoogleMapsUrl =
        host === "maps.google.com" ||
        ((host === "www.google.com" || host === "google.com") &&
          url.pathname.startsWith("/maps"));
      if (isStandardGoogleMapsUrl && hasCoords) {
        return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
      }
    } catch {
      // Invalid URL; fall back to coordinates when available.
    }
  }

  if (hasCoords) {
    return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
  }

  return null;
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
      <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F2C94C]">
        {title}
      </h2>
      {children}
    </div>
  );
}

export type FooterViewProps = {
  siteProfile: SiteProfile | null;
  office: OfficeLocation | null;
};

/** Server-rendered footer presentation used by the footer and markup tests. */
export function FooterView({
  siteProfile,
  office,
}: FooterViewProps) {
  const companyName = siteProfile?.company_name.trim() || "Midroc";
  const tagline = siteProfile?.tagline.trim() ?? "";
  const description = siteProfile?.short_description.trim() ?? "";

  // Quick Links: 5 exact items with verified routes
  const quickLinks = [
    { label: "Staff Login", href: "/admin/", external: false },
    { label: "Road Projects", href: "/projects?category=roads", external: false },
    { label: "Awards", href: "/awards", external: false },
    { label: "News", href: "/news", external: false },
    { label: "Contact Us", href: "/contact", external: false },
  ];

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
      className="mt-auto border-t border-white/10 bg-[#143D29] text-white"
    >
      <Container className="py-16 sm:py-20 lg:py-24">
        <div className="max-w-2xl">
          <Link
            href="/"
            aria-label={`${companyName} home`}
            className="inline-flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C] focus-visible:ring-offset-4 focus-visible:ring-offset-[#143D29]"
          >
            <BrandLogo alt={companyName} variant="white" className="h-12 w-44" />
          </Link>

          {tagline ? (
            <p className="mt-4 text-sm font-medium text-[#F2C94C]">{tagline}</p>
          ) : null}

          {description ? (
            <p className="mt-3 text-sm leading-6 text-white/85 max-w-xl leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>

        <div className="mt-14 grid gap-10 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {/* Quick Links - 5 exact items */}
          <FooterColumn title="QUICK LINKS">
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((link, index) => (
                <li key={index}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={FOOTER_LINK_CLASSES}
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className={FOOTER_LINK_CLASSES}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </FooterColumn>

          {/* Office Location */}
          <FooterColumn title="OFFICE LOCATION">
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
                {/* Google Maps iframe / fallback */}
                {(() => {
                  const mapUrl = getMapEmbedUrl(office);
                  return (
                    <div className="mt-4 w-full h-44 md:h-48 rounded-xl overflow-hidden border border-white/10 shadow-sm bg-white/5">
                      {mapUrl ? (
                        <iframe
                          title={`Map of ${office.name}`}
                          src={mapUrl}
                          className="h-full w-full"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          style={{ border: 0 }}
                          allowFullScreen
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-white/60">
                          Map location unavailable.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </address>
            ) : (
              <p className="mt-4 text-sm text-white/70">
                Office location unavailable.
              </p>
            )}
          </FooterColumn>

          {/* Get In Touch */}
          {channels.length > 0 ? (
            <FooterColumn
              title="GET IN TOUCH"
              className="rounded-2xl bg-black/15 border border-white/10 p-6 sm:p-7"
            >
              <ul className="mt-4 space-y-3">
                {channels.map((channel, index) => {
                  const target = resolveChannelTarget(channel);
                  const label = channel.label.trim();

                  const content = (
                    <>
                      {label ? (
                        <span className="block text-[11px] uppercase tracking-wider text-white/60">
                          {label}
                        </span>
                      ) : null}
                      <span className="block break-words text-white">
                        {channel.value}
                      </span>
                    </>
                  );

                  return (
                    <li key={`${channel.channel_type}-${channel.display_order}-${index}`}>
                      {target ? (
                        <a
                          href={target.href}
                          className={`block ${FOOTER_CARD_LINK_CLASSES}`}
                        >
                          {content}
                        </a>
                      ) : (
                        <span className="block text-sm text-white/70">{content}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </FooterColumn>
          ) : null}
        </div>
      </Container>

      <div className="border-t border-white/10 bg-[#0F2A1D]/70">
        <Container className="py-5">
          <p className="text-xs text-white/70">{copyright}</p>
        </Container>
      </div>
    </footer>
  );
}

/**
 * Async footer. Reuses the request-memoized homepage read and
 * resolves the primary office without inventing a location when the read
 * fails.
 */
export async function Footer() {
  const [homeResult, officeResult] = await Promise.allSettled(
    [getHomePage(), getPrimaryOfficeLocation()],
  );

  return (
    <FooterView
      siteProfile={
        homeResult.status === "fulfilled"
          ? homeResult.value.site_profile
          : null
      }
      office={officeResult.status === "fulfilled" ? officeResult.value : null}
    />
  );
}

/** Height-stable fallback used by the root layout Suspense boundary. */
export function FooterFallback() {
  return (
    <footer aria-hidden="true" className="mt-auto bg-[#143D29]">
      <Container className="py-14 lg:py-16">
        <div className="max-w-xl space-y-3">
          <div className="h-12 w-44 rounded-md bg-white/15" />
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