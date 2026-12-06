# Frontend API contracts

## Status

**Verified:** endpoint paths and serializer fields are implemented in Django. **Implemented:** `frontend/src/lib/api/types.ts` mirrors the public serializer fields and nullability. The API remains the source of truth; no response field is renamed or added by this document.

## Base URL

The server-only client reads `DJANGO_API_BASE_URL`; the value must end with the `/api` prefix. Health is `${DJANGO_API_BASE_URL}/health/`, while versioned data is `${DJANGO_API_BASE_URL}/v1/...`. Local HTTP is allowed only for loopback hosts; non-local hosts require HTTPS. The existing helper's `cache: "no-store"` behavior is verified; a different content cache policy is proposed and documented separately.

The client applies a configurable default 5-second request timeout; callers can override it with `timeoutMs` or use `0` to disable it. Failures are reported as `ApiError` with a safe category (`http`, `timeout`, `network`, or `invalid_response`) and the HTTP status when available. Raw Django response bodies and fetch error text are not retained or exposed.

## Verified routes

| Use | Request | Response notes |
|---|---|---|
| Health | `GET /health/` | Static health object. This is not a v1 endpoint. |
| Homepage | `GET /v1/home/` | Required keys: `site_profile`, `hero_slides`, `about_teaser`, `featured_projects`, `core_values`, `latest_news`; `open_jobs` is conditional. No navigation key. |
| Site profile | `GET /v1/site-profile/` | `company_name`, `tagline`, `short_description`, `logo`, `favicon`, `copyright_text`, `updated_at`. |
| Navigation | `GET /v1/navigation/{code}/` | `code`, `name`, nested `items`; items include `title`, `link_type`, `page_slug`, `href`, `open_new_tab`, `display_order`, `children`. |
| Page detail | `GET /v1/pages/{slug}/` | Published pages only; the API catalog is authoritative for full field list. |
| Sister company list/detail | `GET /v1/sister-companies/`; `GET /v1/sister-companies/{slug}/` | Active companies; detail includes active `sections`. |
| Projects | `GET /v1/project-categories/`, `/v1/projects/`, `/v1/projects/{slug}/` | Lists are paginated; filters and fields are in the endpoint catalogue. |
| News and videos | `GET /v1/news/`, `/v1/news/{slug}/`, `/v1/videos/` | Lists are paginated. |
| Careers | `GET /v1/careers/`, `/v1/careers/{slug}/` | List is paginated; only open jobs are public. |
| Contact locations | `GET /v1/contact/locations/` | Paginated public offices and channels. |

See the [endpoint catalogue](../architecture/api/endpoint-catalog.md) and [serializer design](../architecture/api/serializer-design.md) before defining detailed types. The homepage field names and nested fields are intentionally snake_case because that is the JSON contract.

## TypeScript contracts

The implemented contracts live in `frontend/src/lib/api/types.ts` and are exported from `frontend/src/lib/api/index.ts`. They preserve the exact snake_case field names and model nullability for the homepage, site profile, navigation, pages, company, projects, news/videos, careers, and contact location serializers.

```ts
import type { HomeResponse } from "@/lib/api";

function renderHome(home: HomeResponse) {
  // site_profile and about_teaser are nullable.
  // open_jobs is optional, not guaranteed to be an empty array.
  return home.featured_projects.map((project) => project.slug);
}
```

`HomeResponse` includes `site_profile`, `hero_slides`, `about_teaser`, `featured_projects`, `core_values`, `latest_news`, and optional `open_jobs`. Do not change these JSON keys to camelCase. In particular, `open_jobs` is optional, not guaranteed to be an empty array.

## Pagination

**Verified:** shared DRF pagination uses `count`, `next`, `previous`, and `results`; default page size is 12 and maximum is 50. Follow the server-provided `next` URL until it is `null` when all records are needed, including sitemap generation. Do not assume the first page is complete. Filters and query parameters must follow the endpoint catalogue.

## Contact inquiry

**Deferred:** the backend inquiry route is registered only when `CONTACT_INQUIRY_API_ENABLED=True`, which defaults to `False`. The public frontend should not promise or ship inquiry submission until the feature is deliberately enabled and its deployment, validation, privacy, and error behavior are reviewed. Contact location display remains available independently. Backend support does not imply frontend submission is implemented.
