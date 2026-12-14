import type { Metadata } from "next";
import { Suspense } from "react";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { getProject } from "@/lib/api/projects";

import { ProjectDetailContent } from "./ProjectDetailContent";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = await getProject(slug);
    const description = project.summary.trim();
    return {
      title: project.title.trim(),
      ...(description ? { description } : {}),
    };
  } catch {
    // Missing/invalid projects are handled by the page content (notFound / error boundary).
    return { title: "Project" };
  }
}

export function ProjectDetailLoading() {
  return (
    <InnerPageLayout
      title="Project Details"
      breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Loading..." }]}
    >
      <Container>
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D29]/60">
          <span aria-hidden="true">←</span> Back to Projects
        </div>

        <div className="mt-6 animate-pulse rounded-[28px] border border-neutral-200/70 bg-white p-6 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="min-w-0 space-y-4">
              <div className="h-4 w-28 rounded bg-neutral-200" />
              <div className="h-5 w-full max-w-xl rounded bg-neutral-200" />
              <div className="h-5 w-full max-w-lg rounded bg-neutral-200" />
              <div className="h-5 w-3/4 max-w-md rounded bg-neutral-200" />
            </div>

            <div className="grid gap-x-8 gap-y-5 rounded-[24px] border border-[#143D29]/10 bg-[#F8F9F7] p-6 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <div className="h-4 w-20 rounded bg-neutral-200" />
                  <div className="h-4 w-28 rounded bg-neutral-200" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 animate-pulse overflow-hidden rounded-[28px] border border-neutral-200/70 bg-white shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
          <div className="aspect-[16/10] bg-neutral-200" />
        </div>

        <div className="mt-12 max-w-4xl animate-pulse rounded-[28px] border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
          <div className="h-3 w-28 rounded bg-neutral-200" />
          <div className="mt-4 h-8 w-64 rounded bg-neutral-200" />
          <div className="mt-5 space-y-3">
            <div className="h-4 w-full rounded bg-neutral-200" />
            <div className="h-4 w-full rounded bg-neutral-200" />
            <div className="h-4 w-5/6 rounded bg-neutral-200" />
          </div>
        </div>
      </Container>
    </InnerPageLayout>
  );
}

export default function ProjectPage({ params }: ProjectPageProps) {
  return (
    <Suspense fallback={<ProjectDetailLoading />}>
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
