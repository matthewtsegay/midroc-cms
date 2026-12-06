# Testing strategy

## Commands

Run from `backend/`:

```bash
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py test --noinput -v 1
```

Use `--noinput` to avoid an interactive prompt when a stale test database exists.

## Final stabilization results

| Command | Result |
|---|---|
| `python manage.py check` | `System check identified no issues (0 silenced).` |
| `python manage.py makemigrations --check --dry-run` | `No changes detected` |
| `python manage.py test apps.core apps.projects apps.api --noinput -v 1` | 83 tests OK |
| `python manage.py test --noinput -v 1` | 206 tests OK |

## Coverage by concern

| Concern | Coverage |
|---|---|
| Model validation | Singleton profile, hero button pairing, navigation normalization/cycles/depth, page publishing, project constraints, media rules |
| Serializers | Explicit field sets, excluded fields, absolute media URLs, decimal strings, choice values |
| Visibility | Published/active/open filtering, hidden 404s, inactive categories, public channels |
| Filtering and ordering | Allowlisted parameters, field-style `400`s, nulls-last publication ordering, blank category validation |
| Pagination | Shared page size/max size, paginated vs unpaginated endpoints |
| HTTP methods | Public content endpoints return `405` for writes; health POST returns `405`; homepage write methods return `405` |
| Feature flags | Contact route presence/throttling; homepage `open_jobs` inclusion/omission |
| URLs | Reverse and resolve checks; no duplicate `/api/health/health/` route |
| Performance | Query-count stability for homepage, projects, news, company, and contact endpoints |

## Regression tests added in final stabilization

- `apps.core.tests_api.ApiUrlTests.test_health_post_returns_405`
- `apps.projects.tests_api.ProjectListApiTests.test_blank_category_filter_returns_400`
- `apps.api.tests.HomePayloadTests.test_site_profile_selection_is_deterministic`

## Test conventions

- Use `APITestCase` for API contract tests.
- Clear `SimpleRateThrottle.cache` in API test setup.
- Use `override_settings` for feature flags.
- Use `CaptureQueriesContext` for query-count stability.
- Use `bulk_create` only where intentional bypass of model validation is needed to test defensive API behavior.
