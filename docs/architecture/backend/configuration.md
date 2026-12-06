# Configuration

Source: `backend/config/settings.py` and `backend/.env`.

## Runtime

| Item | Value |
|---|---|
| Python | 3.13.2 declared in `backend/Pipfile` |
| Django | 6.1.3 |
| DRF | 3.18.3 |
| Database | PostgreSQL via `psycopg[binary]` |
| Time zone | UTC (`USE_TZ=True`) |
| ASGI | `config.asgi.application` |
| WSGI | `config.wsgi.application` |

## Environment-driven settings

| Variable | Used for | Default | Current effect |
|---|---|---|---|
| `SECRET_KEY` | Django secret | none | Must be provided |
| `DEBUG` | Debug mode | `False` | False by default |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | PostgreSQL connection | none | Required for local/production runs |
| `CONTACT_INQUIRY_API_ENABLED` | Contact POST route | `False` | Route absent unless true |
| `HOME_INCLUDE_OPEN_JOBS` | Homepage `open_jobs` key | `False` | Key omitted unless true |
| `HOME_ABOUT_PAGE_SLUG` | About teaser source | `about-us` | Published page slug used by homepage |

## DRF defaults

```python
DEFAULT_AUTHENTICATION_CLASSES = [SessionAuthentication]
DEFAULT_PERMISSION_CLASSES = [IsAuthenticated]
DEFAULT_RENDERER_CLASSES = [JSONRenderer]
DEFAULT_PAGINATION_CLASS = "apps.api.pagination.CmsPageNumberPagination"
PAGE_SIZE = 12
DEFAULT_THROTTLE_CLASSES = [AnonRateThrottle, ScopedRateThrottle]
DEFAULT_THROTTLE_RATES = {"anon": "120/hour", "contact": "5/hour"}
```

Public views override authentication to `[]` and permission to `[AllowAny]`.

## Hosts, CORS, and media

| Setting | Current value | Production note |
|---|---|---|
| `ALLOWED_HOSTS` | `localhost`, `127.0.0.1` | Add production hosts explicitly |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Add production origins; no wildcard with credentials |
| `MEDIA_URL` | `media/` | Django serves it only when `DEBUG=True`; production must serve `MEDIA_ROOT` through the configured storage/web server |
| `MEDIA_ROOT` | `backend/media` | Persistent volume required |
| `STATIC_ROOT` | `backend/staticfiles` | Collectstatic in deployment |

## Email

`MAILERS` is configured with a console backend. This is not Django's `EMAIL_BACKEND`. Contact inquiry submission stores data only and does not send email.

## Installed apps

Core, Pages, Company, Services, Projects, News, Careers, and Contact are installed. `apps.api` is a shared package and is not in `INSTALLED_APPS` because it needs no app-registry features.
