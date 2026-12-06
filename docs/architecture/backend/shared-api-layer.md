# Shared API layer

`apps/api` owns cross-cutting API concerns and the single cross-domain endpoint. It owns no models and no migrations.

## `apps/api/urls.py`

- Aggregates Core, Pages, Company, Projects, News, Careers, and Contact API URLconfs under `/api/v1/`.
- Registers `path("home/", HomeView.as_view(), name="home")`.
- Does not register health; health is routed through `apps.core.urls`.

## `apps/api/pagination.py`

`CmsPageNumberPagination`:

| Setting | Value |
|---|---|
| `page_size` | 12 |
| `page_size_query_param` | `page_size` |
| `max_page_size` | 50 |
| Response keys | `count`, `next`, `previous`, `results` |

## `apps/api/filters.py`

Generic, model-agnostic helpers:

- `TRUE_VALUES` / `FALSE_VALUES`
- `parse_boolean`
- `parse_date_value`
- `choice_values`
- `validate_choice`

`validate_ordering` was removed because no view imported it. Domain views keep their own allowlisted ordering maps and field-style error messages.

## `apps/api/permissions.py`

```python
PUBLIC_AUTHENTICATION_CLASSES = []
PUBLIC_PERMISSION_CLASSES = [AllowAny]
```

These constants are used by `HomeView` at `apps/api/views/home.py`. Domain read-only views use the equivalent explicit class attributes.

## `apps/api/throttling.py`

Shared DRF throttling definitions support the global anonymous rate (`120/hour`) and contact scope (`5/hour`) configured in `config/settings.py`. No third-party throttling package is used.

## `apps/api/views/home.py`

`HomeView` is an `APIView` with:

- `authentication_classes = PUBLIC_AUTHENTICATION_CLASSES`
- `permission_classes = PUBLIC_PERMISSION_CLASSES`
- `http_method_names = ["get", "head", "options"]`

It emits required keys plus optional `open_jobs`, caps nested arrays, reuses domain serializers and query helpers, and selects the lowest-pk `SiteProfile` deterministically.

## Import rules

Allowed: `apps/api` → domain serializers/models/query helpers. Forbidden: domain modules → `apps.api.urls` or `apps.api.views.home`.
