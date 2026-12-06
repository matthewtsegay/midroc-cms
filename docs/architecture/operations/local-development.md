# Local development

## Prerequisites

- Python 3.13.2 (see `backend/Pipfile`).
- Pipenv.
- PostgreSQL.
- Node.js/npm only for the separate frontend phase.

## Backend setup

From `backend/`:

```bash
pipenv install --dev
```

Create `backend/.env` with local values for:

```text
SECRET_KEY=local-development-only
DEBUG=True
DB_NAME=midroc_db
DB_USER=<local-user>
DB_PASSWORD=<local-password>
DB_HOST=127.0.0.1
DB_PORT=5432
CONTACT_INQUIRY_API_ENABLED=False
HOME_INCLUDE_OPEN_JOBS=False
HOME_ABOUT_PAGE_SLUG=about-us
```

Then run:

```bash
pipenv run python manage.py migrate
pipenv run python manage.py createsuperuser
pipenv run python manage.py runserver
```

## API base URLs

| URL | Purpose |
|---|---|
| `http://127.0.0.1:8000/api/health/` | Health probe |
| `http://127.0.0.1:8000/api/v1/home/` | Homepage payload |
| `http://127.0.0.1:8000/admin/` | Django Admin CMS |

## Content prerequisites

Seed through Django Admin:

1. One `SiteProfile` (singleton validation applies).
2. Published `ContentPage` with slug matching `HOME_ABOUT_PAGE_SLUG`.
3. Active `HeroSlide` and `CoreValue` records as needed.
4. Published projects in active categories for homepage featured content.
5. Published news articles for `latest_news`.
6. Navigation menus/items only if using `/api/v1/navigation/{code}/`.

## Frontend handoff

The frontend is a separate Next.js app in `frontend/`. Its local API base is:

```text
DJANGO_API_BASE_URL=http://127.0.0.1:8000/api
```

Frontend calls use `/v1/...` appended to that base. Standalone scripts without a browser host may need `APIClient(SERVER_NAME="localhost")`.

No frontend implementation is part of this backend stabilization scope.

## Validation

```bash
cd backend
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py test --noinput -v 1
```
