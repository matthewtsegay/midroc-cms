import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { getProjects } from "@/lib/api/projects";
import { ApiQueryError } from "@/lib/api/query";
import type { ProjectList, ProjectStatus } from "@/lib/api/types";
import { ProjectsHeaderSkeleton } from "@/components/shared/ProjectsLoadingSkeleton";

export const metadata: Metadata = {
  title: "Our Projects",
};

const TABS = ["All", "Ongoing", "Completed", "Road", "Building", "Infrastructure"] as const;
type Tab = (typeof TABS)[number];

const TAB_STATUS: Partial<Record<Tab, ProjectStatus>> = {
  Ongoing: "ONGOING",
  Completed: "COMPLETED",
};

const TAB_CATEGORY: Partial<Record<Tab, string>> = {
  Road: "road",
  Building: "building",
  Infrastructure: "infrastructure",
};

function singleValue(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") return value;
  return value?.[0];
}

function tabFromFilter(value?: string): Tab | null {
  if (!value) return "All";
  const normalized = value.trim().toLowerCase();
  if (!normalized) return "All";
  const match = TABS.find((tab) => tab.toLowerCase() === normalized);
  return match ?? null;
}

function tabFromStatus(value?: string): Tab | null {
  if (!value) return null;
  const normalized = value.trim().toUpperCase();
  if (normalized === "ONGOING") return "Ongoing";
  if (normalized === "COMPLETED") return "Completed";
  if (normalized === "PLANNED" || normalized === "SUSPENDED") return "All"; // valid API status, no dedicated tab
  return null;
}

function tabHref(tab: Tab): string {
  return tab === "All" ? "/projects" : `/projects?filter=${encodeURIComponent(tab.toLowerCase())}`;
}

function matchesTab(project: ProjectList, tab: Tab): boolean {
  const categoryName = (project.category.name || "").toLowerCase();
  const categorySlug = (project.category.slug || "").toLowerCase();
  if (tab === "All") return true;
  if (tab === "Ongoing") return project.status === "ONGOING";
  if (tab === "Completed") return project.status === "COMPLETED";
  if (tab === "Road") return categoryName.includes("road") || categorySlug === "road";
  if (tab === "Building") return categoryName.includes("building") || categorySlug === "building";
  if (tab === "Infrastructure") return categoryName.includes("infrastructure") || categorySlug === "infrastructure";
  return true;
}

function InvalidProjectFilters() {
  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
      <p className="text-lg font-semibold text-[#0C1511]">Invalid project filter</p>
      <p className="mt-2 leading-7 text-[#4B5550]">
        The requested project filter is invalid. Clear it and try again.
      </p>
      <Link
        href="/projects"
        className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#143D29] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#165341] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2"
      >
        View all projects
      </Link>
    </div>
  );
}

export async function ProjectsPageContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filterParam = singleValue(params.filter);
  const statusParam = singleValue(params.status);
  const categoryParam = singleValue(params.category);

  const activeTab = filterParam !== undefined ? tabFromFilter(filterParam) : (tabFromStatus(statusParam) ?? "All");
  if (activeTab === null) {
    return <InvalidProjectFilters />;
  }

  // Build API params. Prefer explicit status/category params; otherwise derive from the selected tab.
  // Backend pagination caps page_size at 50 (CmsPageNumberPagination.max_page_size),
  // so we request the max and fetch subsequent pages to avoid silently omitting projects.
  const apiParams: Record<string, string> = {
    page_size: "50",
    ordering: "-published_at",
  };

  const status = statusParam ?? TAB_STATUS[activeTab];
  const category = categoryParam ?? TAB_CATEGORY[activeTab];
  if (status) apiParams.status = status;
  if (category) apiParams.category = category;

  let allProjects: ProjectList[];
  try {
    const results: ProjectList[] = [];
    let page = 1;
    for (;;) {
      const response = await getProjects({ ...apiParams, page: String(page) });
      results.push(...response.results);
      if (!response.next) break;
      page += 1;
      // Safety guard against unexpected infinite pagination loops.
      if (page > 50) break;
    }
    allProjects = results;
  } catch (error) {
    if (error instanceof ApiQueryError) {
      return <InvalidProjectFilters />;
    }
    throw error;
  }

  // Defensive client-side filter to keep the displayed list/count consistent with the selected tab.
  const filtered = allProjects.filter((project) => matchesTab(project, activeTab));

  return (
    <>
      <div className="rounded-[28px] border border-neutral-200/70 bg-white p-5 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
              Project portfolio
            </p>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl">
              Built for lasting impact
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-[#4B5550] sm:text-base">
              Explore completed landmark projects and active works across roads, buildings, and
              infrastructure.
            </p>
          </div>
          <p className="text-sm font-medium text-[#4B5550]">
            {filtered.length} {filtered.length === 1 ? "project" : "projects"}
          </p>
        </div>

        <nav aria-label="Project filters" className="mt-6 border-t border-neutral-200/70 pt-5">
          <ul className="flex flex-wrap gap-2">
            {TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <li key={tab}>
                  <Link
                    href={tabHref(tab)}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2 ${
                      isActive
                        ? "border-[#143D29] bg-[#143D29] text-white"
                        : "border-neutral-200 bg-[#F8F9F7] text-[#4B5550] hover:border-[#143D29]/30 hover:text-[#143D29]"
                    }`}
                  >
                    {tab}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {filtered.length > 0 ? (
        <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <li key={project.slug} className="h-full">
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-[28px] border border-neutral-200/70 bg-white p-10 text-center shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
          <p className="text-lg font-semibold text-[#0C1511]">No projects found.</p>
          <p className="mt-2 text-sm text-[#4B5550]">
            There are no projects to display for this filter right now.
          </p>
        </div>
      )}
    </>
  );
}

export default function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <InnerPageLayout
      title="Our Projects"
      parentCategory="Our Work"
      subtitle="A portfolio of landmark construction, infrastructure, and civil engineering work delivered across Ethiopia."
      padded={false}
    >
      <div className="bg-[#F8F9F7] py-10 sm:py-14">
        <Container>
          <Suspense fallback={<ProjectsHeaderSkeleton />}>
            <ProjectsPageContent searchParams={searchParams} />
          </Suspense>
        </Container>
      </div>
    </InnerPageLayout>
  );
}
