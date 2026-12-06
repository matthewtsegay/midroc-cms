import type { SearchParams } from "@/lib/api/query";
import { ApiQueryError } from "@/lib/api/query";
import { getProjectCategories, getProjects } from "@/lib/api/projects";
import { PROJECT_STATUS_LABELS, ProjectCard } from "@/components/shared/ProjectCard";
import { Container } from "@/components/ui/Container";
import Link from "next/link";
import type {
  PaginatedResponse,
  ProjectCategory,
  ProjectList,
  ProjectStatus,
} from "@/lib/api/types";

type ProjectsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PROJECT_QUERY_KEYS = [
  "category",
  "status",
  "featured",
  "published_from",
  "published_to",
  "ordering",
  "page",
  "page_size",
] as const;

const PROJECT_FILTER_KEYS = PROJECT_QUERY_KEYS.filter(
  (key) => key !== "page",
);

const PROJECT_DATE_FILTER_KEYS: ReadonlySet<string> = new Set([
  "published_from",
  "published_to",
]);

const PROJECT_FORM_HIDDEN_KEYS = [
  "category",
  "status",
  "featured",
  "ordering",
  "page_size",
] as const;

const PROJECT_STATUSES: readonly ProjectStatus[] = [
  "PLANNED",
  "ONGOING",
  "COMPLETED",
  "SUSPENDED",
];

type ProjectRouteParams = Record<
  string,
  string | readonly string[] | undefined
>;
type ProjectFilterKey = (typeof PROJECT_FILTER_KEYS)[number];
type ProjectFilterOverrides = Partial<
  Record<ProjectFilterKey, string | null>
>;

function getAllowedParams(params: ProjectRouteParams): SearchParams {
  const allowed: Record<
    string,
    string | readonly string[] | undefined
  > = {};

  for (const key of PROJECT_QUERY_KEYS) {
    const value = params[key];
    if (
      value !== undefined &&
      !(PROJECT_DATE_FILTER_KEYS.has(key) && value === "")
    ) {
      allowed[key] = value;
    }
  }

  return allowed;
}

function singleValue(value: string | readonly string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }
  return value?.length === 1 ? value[0] : undefined;
}

function projectsHref(
  params: ProjectRouteParams,
  page: number | null,
  overrides: ProjectFilterOverrides = {},
) {
  const query = new URLSearchParams();

  for (const key of PROJECT_FILTER_KEYS) {
    const value =
      Object.prototype.hasOwnProperty.call(overrides, key)
        ? overrides[key]
        : singleValue(params[key]);

    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  }

  if (page !== null) {
    query.set("page", String(page));
  }

  const serialized = query.toString();
  return serialized ? `/projects?${serialized}` : "/projects";
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
        active
          ? "border-brand-primary bg-brand-primary text-white"
          : "border-line bg-white text-ink hover:border-brand-primary hover:text-brand-primary"
      }`}
    >
      {children}
    </Link>
  );
}

function ProjectFilters({
  categories,
  params,
}: {
  categories: ProjectCategory[];
  params: ProjectRouteParams;
}) {
  const activeCategory = singleValue(params.category)?.trim();
  const activeStatus = singleValue(params.status);
  const rawFeatured = singleValue(params.featured)?.trim().toLowerCase();
  const normalizedFeatured =
    rawFeatured === "1"
      ? "true"
      : rawFeatured === "0"
        ? "false"
        : rawFeatured;
  const activeOrdering = singleValue(params.ordering)?.trim() || undefined;

  return (
    <div className="space-y-6">
      <nav aria-label="Filter projects by category">
        <h2 className="text-sm font-semibold text-brand-dark">Categories</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li>
            <FilterLink
              href={projectsHref(params, 1, { category: null })}
              active={!activeCategory}
            >
              All categories
            </FilterLink>
          </li>
          {categories.map((category) => (
            <li key={category.slug}>
              <FilterLink
                href={projectsHref(params, 1, {
                  category: category.slug,
                })}
                active={activeCategory === category.slug}
              >
                {category.name.trim() || category.slug}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Filter projects by status">
        <h2 className="text-sm font-semibold text-brand-dark">Status</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li>
            <FilterLink
              href={projectsHref(params, 1, {
                status: null,
              })}
              active={!activeStatus}
            >
              All statuses
            </FilterLink>
          </li>
          {PROJECT_STATUSES.map((status) => (
            <li key={status}>
              <FilterLink
                href={projectsHref(params, 1, { status })}
                active={activeStatus === status}
              >
                {PROJECT_STATUS_LABELS[status]}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Filter projects by featured status">
        <h2 className="text-sm font-semibold text-brand-dark">Featured</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li>
            <FilterLink
              href={projectsHref(params, 1, { featured: null })}
              active={!normalizedFeatured}
            >
              All projects
            </FilterLink>
          </li>
          {[
            { value: "true", label: "Featured only" },
            { value: "false", label: "Not featured" },
          ].map((option) => (
            <li key={option.value}>
              <FilterLink
                href={projectsHref(params, 1, {
                  featured: option.value,
                })}
                active={normalizedFeatured === option.value}
              >
                {option.label}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Order projects">
        <h2 className="text-sm font-semibold text-brand-dark">Order</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {[
            { value: null, label: "Default order" },
            { value: "-published_at", label: "Newest" },
            { value: "published_at", label: "Oldest" },
            { value: "title", label: "Title" },
            { value: "category", label: "Category" },
          ].map((option) => (
            <li key={option.value ?? "default"}>
              <FilterLink
                href={projectsHref(params, 1, {
                  ordering: option.value,
                })}
                active={activeOrdering === (option.value ?? undefined)}
              >
                {option.label}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      <form
        method="get"
        action="/projects"
        className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        {PROJECT_FORM_HIDDEN_KEYS.map((key) => {
          const value = singleValue(params[key]);
          return value ? (
            <input key={key} type="hidden" name={key} value={value} />
          ) : null;
        })}
        <div>
          <label
            htmlFor="project-published-from"
            className="block text-sm font-medium text-brand-dark"
          >
            Published from
          </label>
          <input
            id="project-published-from"
            type="date"
            name="published_from"
            defaultValue={singleValue(params.published_from) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <div>
          <label
            htmlFor="project-published-to"
            className="block text-sm font-medium text-brand-dark"
          >
            Published to
          </label>
          <input
            id="project-published-to"
            type="date"
            name="published_to"
            defaultValue={singleValue(params.published_to) ?? ""}
            className="mt-2 min-h-11 w-full rounded-md border border-line px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
        >
          Apply dates
        </button>
      </form>
    </div>
  );
}

function ProjectPagination({
  response,
  page,
  pageSize,
  params,
}: {
  response: PaginatedResponse<ProjectList>;
  page: number;
  pageSize: number;
  params: ProjectRouteParams;
}) {
  const totalPages = Math.ceil(response.count / pageSize);
  const hasPrevious = response.previous !== null && page > 1;
  const hasNext = response.next !== null;

  return (
    <nav
      aria-label="Project result pages"
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
    >
      <span aria-current="page" className="text-sm text-ink-muted">
        Page {page}
        {totalPages > 0 ? ` of ${totalPages}` : ""}
      </span>
      <div className="flex gap-3">
        {hasPrevious ? (
          <Link
            href={projectsHref(params, page - 1)}
            className="inline-flex min-h-11 items-center rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink-muted"
          >
            Previous
          </span>
        )}
        {hasNext ? (
          <Link
            href={projectsHref(params, page + 1)}
            className="inline-flex min-h-11 items-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Next
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink-muted"
          >
            Next
          </span>
        )}
      </div>
    </nav>
  );
}

function InvalidProjectFilters() {
  return (
    <article className="flex-1">
      <Container className="py-16 sm:py-20">
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8"
        >
          <h1 className="text-3xl font-semibold tracking-tight text-brand-dark">
            Projects
          </h1>
          <p className="mt-4 leading-7 text-ink-muted">
            One or more project filters are invalid. Clear the filters and try
            again.
          </p>
          <Link
            href="/projects"
            className="mt-6 inline-flex min-h-11 items-center rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        </section>
      </Container>
    </article>
  );
}

export default async function ProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const routeParams = await searchParams;
  const params = getAllowedParams(routeParams);

  let projects: PaginatedResponse<ProjectList>;
  try {
    projects = await getProjects(params);
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidProjectFilters />;
    }
    throw error;
  }

  const categories = await getProjectCategories({ page_size: "50" });
  const currentPage = Number(singleValue(params.page) ?? "1");
  const pageSize = Number(singleValue(params.page_size) ?? "12");

  return (
    <article className="flex-1">
      <header className="border-b border-line bg-white">
        <Container className="py-12 sm:py-16">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-5xl">
            Projects
          </h1>
          <p className="mt-4 text-sm text-ink-muted">
            {projects.count} {projects.count === 1 ? "project" : "projects"}
          </p>
        </Container>
      </header>

      <Container className="py-10 sm:py-14 lg:py-16">
        <ProjectFilters categories={categories.results} params={params} />

        {projects.results.length > 0 ? (
          <ul
            role="list"
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {projects.results.map((project, index) => (
              <li
                key={`${project.slug || project.title}-${index}`}
                className="h-full"
              >
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 rounded-xl border border-line bg-white p-8 text-ink-muted">
            No projects match these filters.
          </p>
        )}

        {projects.count > 0 ? (
          <ProjectPagination
            response={projects}
            page={currentPage}
            pageSize={pageSize}
            params={params}
          />
        ) : null}
      </Container>
    </article>
  );
}
