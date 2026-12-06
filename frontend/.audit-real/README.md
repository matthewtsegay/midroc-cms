# Midroc frontend

Next.js App Router frontend for the Midroc corporate website. The Stage 5.3
homepage and approved Stage 5.4 routes are implemented. The Stage 6
provider-neutral deployment handoff is documented in
[`docs/architecture/operations/production-deployment.md`](../docs/architecture/operations/production-deployment.md);
production integration is pending an approved staging/API origin and hosting
configuration.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the local environment file from the example:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Set `DJANGO_API_BASE_URL` to the reachable Django API root, including the trailing `/api`. The API client runs on the server only, so this value is not exposed to the browser.

3. Make sure the Django backend is running, then start Next.js:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Content source

All public page content is read at request time from the Django API configured
by `DJANGO_API_BASE_URL`. The frontend has no runtime fixtures or fallback
company content; empty API lists and missing optional sections render as empty
states instead of invented content. Populate and publish content through Django
Admin before reviewing populated layouts.

## Validation

```bash
npm run test
npm run lint
npx tsc --noEmit
npm run build
```

## Implemented public routes

- `/` — homepage and shared navigation/footer.
- `/pages/[slug]` — published CMS page.
- `/projects` and `/projects/[slug]` — project listing and detail.
- `/news` and `/news/[slug]` — news listing and detail.
- `/careers` and `/careers/[slug]` — open vacancies and detail.
- `/contact` — read-only office locations and public contact channels.

The public routes use the documented Django API readers. Contact submission,
maps, sister-company/video indexes, authentication, and sitemap generation are
not part of the current implementation.

See the [frontend documentation](../docs/frontend/README.md) and the [Stage 5.3 plan](../docs/frontend/stage-5.3-plan.md) for architecture, API contracts, and future-stage ownership.
