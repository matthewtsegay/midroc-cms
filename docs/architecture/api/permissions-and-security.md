# Permissions and security

## Policy

- Django Admin remains the CMS authoring tool.
- Public API clients may read published or active content anonymously.
- Public API clients may not create, update, or delete CMS content.
- The only public write endpoint is optional contact inquiry submission.
- Future staff APIs are out of scope and require a separate documented contract.

## Current settings

`REST_FRAMEWORK` is configured in `backend/config/settings.py` as follows:

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.api.pagination.CmsPageNumberPagination",
    "PAGE_SIZE": 12,
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "120/hour",
        "contact": "5/hour",
    },
}
```

Public content views override with:

```python
authentication_classes = []
permission_classes = [AllowAny]
```

Future staff views use the default authentication and explicit staff permissions.

## Permission matrix

| Endpoint | Authentication | Permission | Methods |
|---|---|---|---|
| `/api/health/` | None | Public | GET, HEAD; POST returns `405` |
| All public content endpoints | None | `AllowAny` | GET, HEAD, OPTIONS |
| `/api/v1/videos/` | None | `AllowAny` | GET, HEAD, OPTIONS |
| `/api/v1/contact/locations/` | None | `AllowAny` | GET, HEAD, OPTIONS |
| Contact POST disabled | N/A | Route absent | `404` |
| Contact POST enabled | None | `AllowAny` + throttle | POST, OPTIONS |
| Future staff APIs | Session | Staff role required | Separate contract |

Do not use `ModelViewSet` for public endpoints. Use read-only generic views or tightly scoped APIViews.

## Feature flags

```python
CONTACT_INQUIRY_API_ENABLED = (
    os.getenv("CONTACT_INQUIRY_API_ENABLED", "False").lower() == "true"
)

HOME_INCLUDE_OPEN_JOBS = (
    os.getenv("HOME_INCLUDE_OPEN_JOBS", "False").lower() == "true"
)
```

When a flag is false:

- do not register the contact POST route;
- do not emit `open_jobs` in the homepage response.

## Throttling

Use DRF built-in throttling; no new dependency is required.

- global anonymous rate: `120/hour`;
- contact inquiry scope: `5/hour`;
- apply scoped throttling to the contact POST view only.

Configure trusted-proxy behavior before relying on client IP throttling in production.

## CORS

Current local setting:

```python
CORS_ALLOWED_ORIGINS = ["http://localhost:3000"]
```

CORS is not authorization.

Production requirements:

- configure production origins explicitly;
- do not use wildcard origins with credentials;
- do not make public endpoints depend on cookies;
- define an explicit CSRF and origin policy for any future session-authenticated API.

## Data exposure rules

Never expose:

- `contract_amount`;
- `currency`;
- `created_by`;
- `updated_by`;
- `is_published`;
- `is_active`;
- `is_public`;
- draft, archived, closed, or inactive records;
- contact inquiry PII on any GET endpoint;
- navigation links to non-published pages.

`Project.is_featured` is the approved exception and is exposed in project responses.

Hidden records return `404` instead of `403` so clients cannot distinguish missing records from non-public records.

## Additional risks

- No standard Django `EMAIL_BACKEND` is configured. The `MAILERS` setting is not a Django email backend setting. Contact POST stores data only.
- `ContactInquiry` has no consent field. If consent storage is required, that is a future model decision.
- `body`, `description`, `requirements`, and similar text fields are `TextField`s. Sanitize output if rich HTML is later allowed.
- `map_embed_url` and `external_url` are admin-controlled URLs; render cautiously.
- Do not log request bodies containing contact inquiry PII.
- Bulk `QuerySet.update()` and raw SQL bypass model validation.

## Stage 3.7 Contact API implementation status

- `GET /api/v1/contact/locations/` uses no authentication, `AllowAny`, and GET/HEAD/OPTIONS only.
- Only active `OfficeLocation` records are public. Nested `ContactChannel` records are limited to `is_public=True`.
- The actual `ContactChannel` model has no `is_active` field; no non-public visibility field was invented.
- Public location fields exclude `id`, `is_active`, `is_public`, and `office`.
- Public channels are prefetched with `to_attr="public_channels"`, ordered by `display_order`, then `pk`, to avoid N+1 queries.
- `POST /api/v1/contact/inquiries/` is registered conditionally from `CONTACT_INQUIRY_API_ENABLED`; when false, the route is absent and not reversible, so it is not publicly discoverable.
- When enabled, the inquiry endpoint is anonymous, accepts POST only, and applies the existing `contact` throttle at `5/hour`; throttled requests return `429`.
- `ContactInquiryCreateSerializer` explicitly allowlists `full_name`, `email`, `phone`, `subject`, and `message`. Client status, timestamps, and assignment fields are ignored.
- The server sets `status=NEW`; the model manages timestamps.
- The success response is limited to `id`, `status`, and `created_at`; no inquiry read/list/detail route exists.
- No email delivery or notification is implemented or promised.
- No Contact model fields, migrations, or PostgreSQL data were changed.

## Final stabilization status

- `apps.core.views.health_check` uses `@require_http_methods(["GET", "HEAD"])`; `POST /api/health/` returns `405`.
- `apps.api.permissions.PUBLIC_AUTHENTICATION_CLASSES` and `PUBLIC_PERMISSION_CLASSES` are used by `HomeView`; they are not dead code.
- Unused `validate_ordering` was removed from `apps/api/filters.py`.
- Public write surface is unchanged: no new public write endpoints were introduced.
