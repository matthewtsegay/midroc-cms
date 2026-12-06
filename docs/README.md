# Documentation index

Canonical architecture and API documentation for the Midroc corporate website backend.

## Start here

- [Frontend implementation status](frontend/README.md) — verified Stage 5.2 foundation, proposed Next.js architecture, API contracts, sitemap/cache policy, and nine Mermaid diagrams.

- [Software Architecture and Design Document](architecture/software-architecture-and-design.md) — authoritative SADD.
- [API architecture](architecture/api/api-architecture.md) — module ownership, URL aggregation, homepage orchestration.
- [Endpoint catalogue](architecture/api/endpoint-catalog.md) — exact public API surface.
- [Database design](architecture/database/database-design.md) — entities, lifecycle, validation strategy.

## Tree

```text
docs/
├── README.md
└── architecture/
    ├── software-architecture-and-design.md
    ├── api/
    │   ├── api-architecture.md
    │   ├── endpoint-catalog.md
    │   ├── serializer-design.md
    │   ├── filtering-pagination.md
    │   ├── permissions-and-security.md
    │   ├── cms-publishing-workflows.md
    │   └── implementation-prerequisites.md
    ├── database/
    │   ├── database-design.md
    │   ├── relationships.md
    │   ├── constraints-and-indexes.md
    │   └── implementation-notes.md
    ├── backend/
    │   ├── app-structure.md
    │   ├── domain-modules.md
    │   ├── shared-api-layer.md
    │   ├── configuration.md
    │   └── testing-strategy.md
    ├── operations/
    │   ├── local-development.md
    │   └── validation-and-release-checklist.md
    └── diagrams/
        ├── system-context.mmd
        ├── container.mmd
        ├── component.mmd
        ├── sequence-request.mmd
        ├── sequence-cms-publishing.mmd
        ├── request-flows.mmd
        ├── erd.mmd
        └── deployment.mmd
```

## Source of truth

Source code wins over prose. When a document and the repository disagree, update the document after verifying the code and tests. The following are verification commands for the backend:

```bash
cd backend
pipenv run python manage.py check
pipenv run python manage.py makemigrations --check --dry-run
pipenv run python manage.py test --noinput -v 1
```

Last verified result: check OK, no migration changes, 206 tests OK.

## Diagrams

All diagrams are Mermaid `.mmd` source files. No Mermaid renderer (`mmdc`) or Mermaid npm dependency exists in this repository, so no SVG/PNG output is committed. Render locally with an external Mermaid renderer if needed; do not install packages as part of backend work.

The proposed frontend architecture and nine Mermaid diagrams are documented in [docs/frontend](frontend/README.md). Mermaid source remains canonical; no renderer or generated image is added.
