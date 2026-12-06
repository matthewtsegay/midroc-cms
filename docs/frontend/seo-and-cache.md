# SEO, sitemap, and content cache policy

## Status

All sitemap and SEO generation described below is **proposed**; no generated sitemap or metadata integration is present in the frontend. `cacheComponents: true` is **verified configuration** in `frontend/next.config.ts`. Publish-triggered invalidation is a **future integration**, not an existing feature.

## Sitemap generation

**Proposed:** generate the sitemap from public, published frontend routes and public API records. Include stable top-level routes and detail routes only when the corresponding public record is present. Use URL construction with one canonical origin and exclude private/admin/API URLs.

DRF list endpoints paginate. For each endpoint used to discover route slugs (for example pages if a list is later exposed, projects, news, careers, and sister companies), follow every response `next` URL until `null`. The current Pages API has detail-by-slug but no page list endpoint; do not claim that all CMS pages can be enumerated through the current API. A future sitemap must either use an approved page index endpoint, a separately provided list of published slugs, or omit undiscoverable CMS routes. Do not change the backend contract as part of this frontend documentation stage.

Use `lastModified` only when the corresponding public API response provides a real timestamp and its meaning is suitable for sitemap freshness. Known examples include `published_at` on content types that expose it and `updated_at` on the site profile; many list/detail contracts do not expose an update timestamp. Do not substitute build time, current time, filesystem time, slug, or a fabricated timestamp. Omit `lastModified` when no suitable real timestamp is available. Do not treat a publication timestamp as a last-edit timestamp; use it only if the sitemap policy explicitly defines it as publication time.

## Metadata

**Proposed:** derive titles/descriptions from fields actually returned by the relevant serializer (including sister company `seo_title` and `seo_description` when present). Escape and validate canonical URLs; do not fabricate metadata fields. For records without SEO fields, use a reviewed site-level default or omit the value. Metadata generation should handle missing pages/records as not found.

## Cache Components and freshness

**Verified configuration:** Next.js `16.4.6` and React `19.3.0`/React DOM `19.3.0` match package.json, lockfile, and installed package metadata. `cacheComponents: true` and `partialPrefetching: true` are configured. Existing `apiGet` uses `cache: "no-store"`; application routes currently do not consume it.

**Proposed:** select cache boundaries and freshness targets per content type after implementation-specific review against the installed Next.js documentation. Clearly communicate expected CMS update delay. The config toggle alone does not establish caching of Django data.

**Future integration:** no content-publishing webhook is present or confirmed in Django. A future signed webhook could trigger Next.js path/tag invalidation after publish/unpublish, but authentication, replay protection, retries, idempotency, event payload, and delivery monitoring require a separate design. Until that exists, no document or UI should describe webhook invalidation as active.

## Diagram references

- [Cache and future invalidation](diagrams/cache-invalidation-future.mmd)
- [Paginated sitemap generation](diagrams/sitemap-pagination.mmd)
