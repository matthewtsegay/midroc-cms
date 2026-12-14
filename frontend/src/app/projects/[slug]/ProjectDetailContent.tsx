import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { PROJECT_STATUS_CLASSES, PROJECT_STATUS_LABELS, ProjectCard } from "@/components/shared/ProjectCard";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/errors";
import { getProject, getProjects } from "@/lib/api/projects";
import { ApiQueryError } from "@/lib/api/query";
import type { PaginatedResponse, ProjectDetail, ProjectImage, ProjectList } from "@/lib/api/types";

async function loadProject(slug: string): Promise<ProjectDetail> {
  try {
    return await getProject(slug);
  } catch (error) {
    if (
      (error instanceof ApiError && error.category === "http" && error.status === 404) ||
      (error instanceof ApiQueryError && error.parameter === "slug")
    ) {
      notFound();
    }
    throw error;
  }
}

async function loadRelatedProjects(
  currentSlug: string,
  categoryName: string,
  status: string,
): Promise<ProjectList[]> {
  try {
    const response: PaginatedResponse<ProjectList> = await getProjects({
      page_size: "10",
      ordering: "-published_at",
    });
    return response.results
      .filter(
        (p) =>
          p.slug !== currentSlug &&
          (p.category.name === categoryName || p.status === status),
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function ProjectImageFigure({
  image,
  preload = false,
}: {
  image: ProjectImage;
  preload?: boolean;
}) {
  const caption = image.caption.trim();
  return (
    <figure className="overflow-hidden rounded-[28px] border border-neutral-200/70 bg-white shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
      <div className="relative aspect-[16/10] bg-brand-primary-soft">
        <Image
          src={image.image}
          alt={image.alt_text}
          fill
          preload={preload}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      {caption ? (
        <figcaption className="px-5 py-4 text-sm leading-6 text-[#4B5550]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

type ProjectDetailContentProps = {
  params: Promise<{ slug: string }>;
};

export async function ProjectDetailContent({ params }: ProjectDetailContentProps) {
  const { slug } = await params;
  const project = await loadProject(slug);
  const related = await loadRelatedProjects(slug, project.category.name, project.status);
  const description = project.description.trim();
  const location = project.location.trim();
  const client = project.client.trim();
  const startDate = formatDate(project.start_date);
  const endDate = formatDate(project.end_date);
  const publishedDate = formatDate(project.published_at);
  const categoryName = project.category.name.trim();
  const galleryImages = project.cover_image
    ? project.images.filter((image) => image.image !== project.cover_image?.image)
    : project.images;

  return (
    <InnerPageLayout
      title={project.title}
      breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: project.title }]}
      bannerImage={project.cover_image?.image ?? null}
    >
      <Container>
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D29] underline decoration-[#D9A826] underline-offset-4 hover:text-[#0C1511]"
        >
          <span aria-hidden="true">←</span> Back to Projects
        </Link>

        <div className="mt-6 rounded-[28px] border border-neutral-200/70 bg-white p-6 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="min-w-0">
              {categoryName ? (
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#D9A826]">
                  {categoryName}
                </p>
              ) : null}
              <p className="mt-4 whitespace-pre-line text-lg leading-8 text-[#4B5550] sm:text-base">
                {project.summary}
              </p>
            </div>

            <dl className="grid gap-x-8 gap-y-5 rounded-[24px] border border-[#143D29]/10 bg-[#F8F9F7] p-6 text-sm sm:grid-cols-2">
              {categoryName ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Category</dt>
                  <dd className="mt-1 text-[#0C1511]">{categoryName}</dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold text-[#4B5550]">Status</dt>
                <dd className="mt-2">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${PROJECT_STATUS_CLASSES[project.status]}`}
                  >
                    {PROJECT_STATUS_LABELS[project.status]}
                  </span>
                </dd>
              </div>
              {location ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Location</dt>
                  <dd className="mt-1 text-[#0C1511]">{location}</dd>
                </div>
              ) : null}
              {client ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Client</dt>
                  <dd className="mt-1 text-[#0C1511]">{client}</dd>
                </div>
              ) : null}
              {startDate ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Start date</dt>
                  <dd className="mt-1 text-[#0C1511]">
                    <time dateTime={project.start_date ?? undefined}>{startDate}</time>
                  </dd>
                </div>
              ) : null}
              {endDate ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">End date</dt>
                  <dd className="mt-1 text-[#0C1511]">
                    <time dateTime={project.end_date ?? undefined}>{endDate}</time>
                  </dd>
                </div>
              ) : null}
              {project.progress_percent ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Progress</dt>
                  <dd className="mt-1 text-[#0C1511]">{project.progress_percent}%</dd>
                </div>
              ) : null}
              {publishedDate ? (
                <div>
                  <dt className="font-semibold text-[#4B5550]">Published</dt>
                  <dd className="mt-1 text-[#0C1511]">
                    <time dateTime={project.published_at ?? undefined}>{publishedDate}</time>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        {project.cover_image ? (
          <div className="mt-10">
            <ProjectImageFigure image={project.cover_image} preload />
          </div>
        ) : null}

        {description ? (
          <section
            aria-labelledby="project-description-heading"
            className="mt-12 max-w-4xl rounded-[28px] border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
              Project overview
            </p>
            <h2
              id="project-description-heading"
              className="mt-4 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl"
            >
              Engineering Overview
            </h2>
            <p className="mt-5 whitespace-pre-line text-base leading-8 text-[#4B5550] sm:text-lg">
              {project.description}
            </p>
          </section>
        ) : null}

        {galleryImages.length > 0 ? (
          <section aria-labelledby="project-gallery-heading" className="mt-12">
            <h2
              id="project-gallery-heading"
              className="text-2xl font-extrabold tracking-tight text-[#0C1511]"
            >
              Project Images
            </h2>
            <ul role="list" className="mt-6 grid gap-6 lg:grid-cols-2">
              {galleryImages.map((image) => (
                <li key={`${image.image}-${image.display_order}`}>
                  <ProjectImageFigure image={image} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section
            aria-labelledby="related-projects-heading"
            className="mt-14 border-t border-neutral-200/80 pt-12"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
                  More work
                </p>
                <h2
                  id="related-projects-heading"
                  className="mt-3 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl"
                >
                  Related Projects
                </h2>
              </div>
              <Link
                href="/projects"
                className="hidden text-sm font-semibold text-[#143D29] underline decoration-[#D9A826] underline-offset-4 sm:inline-flex"
              >
                All projects
              </Link>
            </div>
            <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((rp) => (
                <li key={rp.slug} className="h-full">
                  <ProjectCard project={rp} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </InnerPageLayout>
  );
}
