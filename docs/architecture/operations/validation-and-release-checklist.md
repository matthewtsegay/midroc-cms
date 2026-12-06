# Validation and release checklist

For provider-neutral runtime, environment, sequencing, and rollback guidance,
see the [production deployment readiness handoff](production-deployment.md).

## Integration readiness

Backend integration with Next.js is ready against the documented `/api/v1/` contract. Production deployment is conditional on the hardening gates below.

## Mandatory validation gates

Run from `backend/`:

```bash
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py test --noinput -v 1
```

Acceptance:

- `check`: no issues.
- `makemigrations --check --dry-run`: `No changes detected`.
- Full suite: 206 tests OK.
- `GET /api/health/` → `200`; `POST /api/health/` → `405`.
- `GET /api/v1/home/` → required keys present; `open_jobs` only when enabled.
- `GET /api/v1/projects/?category=` → `400` with a `category` field error.
- No public write methods on content endpoints.

## Configuration gates

- `SECRET_KEY` supplied from secret storage; not committed.
- `DEBUG=False`.
- `ALLOWED_HOSTS` contains production hostnames only.
- `CORS_ALLOWED_ORIGINS` contains explicit production frontend origins; no wildcard with credentials.
- TLS terminated at the edge.
- Trusted-proxy headers configured before relying on client-IP throttling.
- `CONTACT_INQUIRY_API_ENABLED` set deliberately; `False` unless the write endpoint is wanted.
- `HOME_INCLUDE_OPEN_JOBS` set deliberately.
- `HOME_ABOUT_PAGE_SLUG` points to a published About page.

## Data and media gates

- PostgreSQL migrations applied; no unapplied migrations.
- Database backups and restore procedure verified.
- `MEDIA_ROOT` on a persistent volume; media served through the web/server layer.
- `collectstatic` completed; static files served correctly.
- Django Admin access restricted and audited.
- Singleton `SiteProfile` created through Admin, not bulk import.

## Security review gates

- No public serializer exposes `contract_amount`, `currency`, audit users, publish flags, or private inquiry data.
- Hidden records return `404`.
- Navigation URLs are normalized and validated by model/admin/API.
- Contact inquiry PII is not logged or emailed.
- No standard `EMAIL_BACKEND` is assumed; `MAILERS` is not an email backend.
- Decide explicitly whether inquiry consent storage is required.

## Operational gates

- Health probe wired to monitoring.
- Logs exclude request bodies containing contact inquiry PII.
- Rate-limit behavior verified for anonymous and contact scopes.
- Runbook covers CMS publishing, draft/published transitions, and closing jobs manually.
- Rollback plan verified.

## Non-goals before release

- Starting Next.js frontend implementation.
- Adding models, migrations, or packages.
- Enabling email delivery.
- Rendering Mermaid diagrams (no renderer installed).
- Claiming production readiness before the gates above pass.
