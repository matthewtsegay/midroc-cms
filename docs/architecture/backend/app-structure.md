# Backend app structure

## Layout

```text
backend/
├── config/
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
└── apps/
    ├── api/
    │   ├── urls.py
    │   ├── pagination.py
    │   ├── filters.py
    │   ├── permissions.py
    │   ├── throttling.py
    │   ├── tests.py
    │   └── views/
    │       ├── __init__.py
    │       └── home.py
    ├── core/
    │   ├── models.py, admin.py, urls.py, views.py
    │   └── api/ (serializers, views, urls, tests)
    ├── pages/
    │   ├── models.py, admin.py
    │   └── api/
    ├── company/
    │   ├── models.py, admin.py
    │   └── api/
    ├── services/
    │   ├── apps.py
    │   └── no models and no API package
    ├── projects/
    │   ├── models.py, admin.py
    │   └── api/
    ├── news/
    │   ├── models.py, admin.py
    │   └── api/
    ├── careers/
    │   ├── models.py, admin.py
    │   └── api/
    └── contact/
        ├── models.py, admin.py
        └── api/
```

## Ownership rules

- Models, migrations, admin configuration, serializers, views, and domain URLs stay in the owning domain app.
- `apps/api` contains no models or migrations.
- `apps/api/urls.py` includes each domain URLconf once under `/api/v1/`.
- Domain URLconfs do not repeat `/api/v1/` and use namespaced route names.
- Domain API modules may import `apps/api` shared helpers.
- Domain API modules do not import `apps.api.urls` or `apps.api.views.home`.
- Health remains in `apps.core.urls`; it is not registered in `apps.api.urls`.

## Verification

Run from `backend/`:

```bash
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py test --noinput -v 1
```

Last verified: check OK, no migration changes, 206 tests OK.
