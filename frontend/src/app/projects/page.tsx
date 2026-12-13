import Link from "next/link";
import type { ProjectList } from "@/lib/api/types";
import { getCuratedProjects, toProjectList } from "@/lib/projects-content";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TABS = ["All", "Ongoing", "Completed", "Road", "Building", "Infrastructure"] as const;
type Tab = (typeof TABS)[number];

function one(v: string | string[] | undefined) { return typeof v === "string" ? v : v?.[0]; }
function tabFrom(v?: string): Tab { const t = TABS.find((x) => x.toLowerCase() === (v || "").toLowerCase()); return t || "All"; }
function matches(project: ProjectList & { kind?: string }, tab: Tab) {
  const kind = project.kind?.toLowerCase();
  const cat = (project.category.name || "").toLowerCase();
  if (tab === "All") return true;
  if (tab === "Ongoing") return project.status === "ONGOING";
  if (tab === "Completed") return project.status === "COMPLETED";
  if (tab === "Road") return cat.includes("road") || kind === "road";
  if (tab === "Building") return cat.includes("building") || kind === "building";
  if (tab === "Infrastructure") return cat.includes("infrastructure") || kind === "infrastructure";
  return true;
}

export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const active = tabFrom(one(params.filter) || one(params.status) || one(params.category));
  const curated = getCuratedProjects();
  const list = curated.filter((p) => matches({ ...toProjectList(p), kind: p.kind }, active));
  const featured = curated.filter((p) => p.segment === "flagship").slice(0, 2);

  return (
    <InnerPageLayout title="Our Projects" parentCategory="Our Work" subtitle="A portfolio of landmark construction, infrastructure, and civil engineering work delivered across Ethiopia." padded={false}>
      <div className="bg-[#F8F9F7] py-10 sm:py-14">
        <Container>
          <div className="rounded-[28px] border border-neutral-200/70 bg-white p-5 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">Project portfolio</p>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl">Built for lasting impact</h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-[#4B5550] sm:text-base">Explore completed landmark projects and active works across roads, buildings, and infrastructure.</p>
              </div>
              <p className="text-sm font-medium text-[#4B5550]">{list.length} {list.length === 1 ? "project" : "projects"}</p>
            </div>

            <nav aria-label="Project filters" className="mt-6 border-t border-neutral-200/70 pt-5">
              <ul className="flex flex-wrap gap-2">
                {TABS.map((tab) => {
                  const isActive = active === tab;
                  const href = tab === "All" ? "/projects" : `/projects?filter=${encodeURIComponent(tab.toLowerCase())}`;
                  return (
                    <li key={tab}>
                      <Link href={href} aria-current={isActive ? "page" : undefined}
                        className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2 ${isActive ? "border-[#143D29] bg-[#143D29] text-white" : "border-neutral-200 bg-[#F8F9F7] text-[#4B5550] hover:border-[#143D29]/30 hover:text-[#143D29]"}`}>
                        {tab}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {active === "All" && featured.length > 0 ? (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {featured.map((p) => (
                <Link key={p.slug} href={`/projects/${encodeURIComponent(p.slug)}`} className="group relative overflow-hidden rounded-[28px] border border-neutral-200/70 bg-[#0C1511] shadow-[0_2px_14px_rgba(12,21,17,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0C1511]/85 via-[#0C1511]/35 to-transparent" />
                  <div className="relative flex min-h-[320px] flex-col justify-end p-7 sm:p-8">
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F2C94C]">{p.category.name} · {p.status === "COMPLETED" ? "Completed" : "Ongoing"}</p>
                    {p.amharicTitle ? <p className="mt-3 text-sm font-medium text-white/80">{p.amharicTitle}</p> : null}
                    <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{p.title}</h3>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-white/82 line-clamp-2">{p.readMore}</p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-[#D9A826] underline-offset-4">Read more <span aria-hidden="true">→</span></span>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}

          {list.length > 0 ? (
            <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((project) => (
                <li key={project.slug} className="h-full"><ProjectCard project={toProjectList(project)} /></li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-[28px] border border-neutral-200/70 bg-white p-10 text-center shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
              <p className="text-lg font-semibold text-[#0C1511]">No projects in this category yet.</p>
              <p className="mt-2 text-sm text-[#4B5550]">Please select another filter to view more projects.</p>
            </div>
          )}
        </Container>
      </div>
    </InnerPageLayout>
  );
}
