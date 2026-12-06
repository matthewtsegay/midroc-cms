# Production deployment readiness

## Status and deployment topology

This is a provider-neutral deployment handoff, not a record of a deployment.
The checkout contains separate applications in `frontend/` and `backend/`.
The intended production topology is a Next.js Node.js server and a Django REST
API server behind HTTPS termination, with PostgreSQL and persistent media
storage. No hosting provider, production domain, staging API URL, or deployment
pipeline is configured in this repository.

The backend `Pipfile`/lockfile does not include a production WSGI or ASGI
application server. Select and provision the approved server and its pinned
version with the hosting owner before deployment. `manage.py runserver` is for
development and must not be used as the production server.

## Runtime requirements

| Component | Repository evidence | Production requirement |
|---|---|---|
| Frontend | Next.js `16.4.6`, React `19.3.0`; installed Next.js requires Node `>=20.9.0` | A supported Node.js server runtime; build and serve with the same application configuration |
| Backend | Django project, Python `3.13.2` in `backend/Pipfile` | Approved WSGI/ASGI server, TLS-terminating reverse proxy, and restricted Django Admin access |
| Database | PostgreSQL driver and local PostgreSQL configuration | Managed or operated PostgreSQL, applied migrations, backups, and tested restore procedure |
| Media | Django `MEDIA_ROOT`/`MEDIA_URL`; Next image policy scopes remote images to API `/media/**` | Persistent media storage served over HTTPS and reachable from the Next.js server |
| Static assets | Django `STATIC_ROOT` | Run `collectstatic` and serve collected assets through the approved static-file layer |

The frontend is a server-rendered App Router application, not a static export.
It needs a persistent Node.js runtime capable of `next start`. The shared API
client uses `cache: "no-store"`; server-side API reachability is required during
requests, and no persistent frontend API cache is configured.

## Required configuration

### Frontend server

Provide these values through the hosting platform's environment configuration,
not source control:

| Variable | Requirement |
|---|---|
| `DJANGO_API_BASE_URL` | Required server-only URL in the form `https://<approved-api-host>/api`. The actual host must be supplied by the deployment administrator; it is not known in this checkout. Do not include credentials, and do not prefix it with `NEXT_PUBLIC_`. |
| `NODE_ENV` | Set/managed as `production` by the Node.js runtime. |
| `PORT` | Optional; set only if required by the selected host. `next start` otherwise uses its default port. |

Set `DJANGO_API_BASE_URL` during both `npm run build` and runtime startup. The
Next.js image configuration is derived from this value at build time and permits
only the matching API host and `/media/**` path. Use the same approved HTTPS
origin at build and runtime. A missing or invalid value leaves remote image
configuration closed; non-loopback HTTP is rejected by API and image
configuration validation. TLS certificate verification must remain enabled.

The committed `.env.example` is for local setup and uses loopback HTTP. Do not
copy that local URL into a deployed environment. `.env.local` is
developer-specific, ignored by Git, and must not be edited or promoted as a
production configuration file.

### Django server

Supply through secret storage or deployment environment:

- `SECRET_KEY` from secret storage; never commit or print it;
- `DEBUG=False`;
- `ALLOWED_HOSTS` restricted to the approved API hostnames;
- PostgreSQL `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`;
- explicit `CORS_ALLOWED_ORIGINS` for approved browser origins, with no wildcard
  when credentials are enabled;
- deliberate values for `CONTACT_INQUIRY_API_ENABLED` (keep false unless
  separately approved), `HOME_INCLUDE_OPEN_JOBS`, and
  `HOME_ABOUT_PAGE_SLUG`.

The frontend's current public content requests are server-to-server. Do not
enable browser-side API fetching to work around CORS. Keep inquiry submission
disabled and do not add authentication or administrative capabilities in this
stage.

## Build, start, and deployment sequence

### Frontend

From `frontend/`, with the approved `DJANGO_API_BASE_URL` supplied to the build
environment:

```powershell
npm ci
npm run lint
npx tsc --noEmit
npm run test
npm run build
npm run start
```

`npm run start` must run as the managed production service behind the approved
HTTPS reverse proxy. Do not use `npm run dev` in production.

### Backend

From `backend/`, after the production server and environment have been approved:

```powershell
pipenv install --deploy --ignore-pipfile
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py migrate --noinput
pipenv run python manage.py collectstatic --noinput
```

Run the application with the deployment-approved WSGI/ASGI server; its command
cannot be specified until that server and hosting architecture are selected.
Do not run migrations against production until backups and rollback procedures
are confirmed.

### Recommended release order

1. Provision HTTPS, the approved domains, the Node/Python runtimes, the
   production application server, PostgreSQL, persistent media, static-file
   serving, monitoring, and secret storage.
2. Configure Django production settings; apply migrations after backup and
   publish the intended SiteProfile, active `main` navigation menu, About page,
   and any content required by the release.
3. Verify the Django health check and public API responses over HTTPS.
4. Build the frontend with the approved API base URL; deploy and start the Node
   service.
5. Run the smoke checks below from the deployed frontend and API origins before
   promoting traffic.

## Health and smoke checks

Health URL:

```text
https://<approved-api-host>/api/health/
```

The expected health method is `GET` (and `HEAD`); public content endpoints are
anonymous read-only `GET` endpoints. Verify these routes against the actual
staging or production API before release:

- `/api/v1/home/`
- `/api/v1/navigation/main/`
- `/api/v1/pages/{published-slug}/`
- `/api/v1/project-categories/`
- `/api/v1/projects/` and `/api/v1/projects/{published-slug}/`
- `/api/v1/news/` and `/api/v1/news/{published-slug}/`
- `/api/v1/careers/` and `/api/v1/careers/{open-slug}/`
- `/api/v1/contact/locations/` across all pages.

Confirm JSON field names, nullable values, DRF pagination, visibility rules,
and absolute media URLs. Do not turn missing content into fabricated fixtures.
If a list is legitimately empty, verify its empty state. A missing active `main`
menu or missing required content must be resolved by content/configuration
owners, not by hard-coded frontend content.

In a browser, check `/`, all eight Stage 5.4 route patterns, a real detail 404,
navigation, footer, images, and desktop/mobile layouts at 1440×900 and 390×844.
Record staging/production checks separately from local mock review.

### Local production-preview browser review

The isolated production build was served against the local Django API URL. At **1440×900** and **390×844**, all nine route patterns
were visited. The home and list routes rendered, the available list data was
empty, and no horizontal overflow was measured. The contact route showed its
empty-office state. No published detail records or media were available for
content/image review. The mobile menu could not be verified against real
navigation because `/api/v1/navigation/main/` returns 404 in the local database;
the shared header showed its safe “Navigation unavailable” fallback.

Nonexistent detail slugs rendered the Next.js “Not found” UI and added
`noindex`, but the streamed responses had HTTP 200. This matches the current
Partial Prerendering/streaming behavior where the status cannot be changed
after the shell begins streaming; verify this behavior and any hosting/CDN
requirements with the deployment owner.

The repeated browser sweep consumed the local API's anonymous throttle budget.
Subsequent requests returned HTTP 429 and the frontend rendered its generic
error boundary. Those 429s were produced by this local verification activity;
they are not staging/production results. The temporary frontend and Django
servers were stopped afterward.

## SEO, security, and operations

- Review page-specific metadata and the generic not-found response after the
  production domains are known. Do not invent canonical URLs.
- No `robots.txt` or sitemap route was found under `frontend/src/app`; sitemap
  generation remains a separate approved task.
- Keep `DJANGO_API_BASE_URL` server-side and out of all `NEXT_PUBLIC_*` values.
- Keep TLS verification enabled. The remote image allowlist is scoped to the
  configured API hostname and `/media/**`; do not add wildcard hosts.
- Preserve safe `ApiError` handling and the existing request timeout. Do not
  log private environment values, request bodies, or backend error bodies.
- Verify Django backups/restores, admin access controls, health monitoring,
  log redaction, rate limits, and media persistence using the backend release
  checklist.

## Rollback

Keep the previous frontend release and its matching configuration available for
rollback. Roll back the frontend independently only while it remains compatible
with the deployed backend contract. Database migrations must be reviewed for
backward compatibility; restore database backups only through the approved
incident procedure. Never reset or discard production data as a deployment
rollback shortcut.

## Current blockers

- No approved staging or production API origin is supplied; actual deployed API
  integration and external image reachability remain unverified.
- Local development has no active `main` navigation menu and no published CMS
  page, projects, news, careers, or office locations. Local responses therefore
  cannot demonstrate populated pages or media behavior.
- No hosting provider, domain, production secrets, CORS/host allowlists, or
  production app-server choice is supplied.
- The backend dependency manifest does not declare a production WSGI/ASGI
  server.

**Deployment classification: blocked pending infrastructure and configuration.**
The repository-side safeguards and provider-neutral handoff are prepared, but
deployment must wait for the blockers above and a successful staging smoke
test.

## Local API smoke results

These are read-only responses from the repository's local Django development
configuration, not from an approved staging or production system:

| GET endpoint | Local result | Verification |
|---|---:|---|
| `/api/health/` | 200 | JSON keys `status`, `message` |
| `/api/v1/home/` | 200 | Homepage keys present; optional `open_jobs` was not emitted |
| `/api/v1/navigation/main/` | 404 | No usable active `main` menu is configured in the local database |
| `/api/v1/project-categories/` | 200 | DRF envelope; 3 category results with `name`, `slug`, `description`, `display_order` |
| `/api/v1/projects/` | 200 | DRF envelope; zero published project results |
| `/api/v1/news/` | 200 | DRF envelope; zero published news results |
| `/api/v1/careers/` | 200 | DRF envelope; zero open-career results |
| `/api/v1/contact/locations/` | 200 | DRF envelope; zero published office results |
| CMS/project/news/career detail endpoints | 404 for synthetic missing slugs | No published slug was available, so positive detail/media responses were not available |

With no detail records, actual serialized detail fields, media URLs, and image
fetches could not be exercised over HTTP. Serializer source, existing backend
tests, and the API catalogue provide the contract evidence; they do not
substitute for the required staging verification.

## Repository validation performed for Stage 6

| Check | Result |
|---|---|
| Focused mock/image-policy tests | 2 files, 14 tests passed |
| Full frontend suite | `npm run test -- --maxWorkers=1 --pool=threads`: 21 files, 203 tests passed |
| Frontend ESLint | `npm run lint`: passed |
| Frontend TypeScript | `npx tsc --noEmit`: passed |
| Isolated default Turbopack production build | `npm run build`: passed using a source copy and loopback API placeholder; the shared frontend `.next` directory was not touched |
| Mock fixture output scan | 83 distinctive fixture strings checked across 307 build text artifacts; 0 content matches |
| Django system check | `pipenv run python manage.py check`: passed |
| Django migration drift | `pipenv run python manage.py makemigrations --check --dry-run`: no changes detected |
| Django tests | `pipenv run python manage.py test --noinput -v 1`: 206 tests passed |
