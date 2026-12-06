import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/Container";
import {
  PROJECT_STATUS_CLASSES,
  PROJECT_STATUS_LABELS,
} from "@/components/shared/ProjectCard";
import { ApiError } from "@/lib/api/errors";
import { getProject } from "@/lib/api/projects";
import { ApiQueryError } from "@/lib/api/query";
import type { ProjectDetail, ProjectImage } from "@/lib/api/types";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

async function loadProject(slug: string): Promise<ProjectDetail> {
  try {
    return await getProject(slug);
  } catch (error) {
    if (
      (error instanceof ApiError &&
        error.category === "http" &&
        error.status === 404) ||
      (error instanceof ApiQueryError && error.parameter === "slug")
    ) {
      notFound();
    }

    throw error;
  }
}

function formatDate(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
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
    <figure className="overflow-hidden rounded-2xl border border-line bg-white">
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
        <figcaption className="px-4 py-3 text-sm leading-6 text-ink-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await loadProject(slug);
  const description = project.summary.trim();

  return {
    title: project.title.trim(),
    ...(description ? { description } : {}),
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await loadProject(slug);
  const summary = project.summary.trim();
  const description = project.description.trim();
  const location = project.location.trim();
  const client = project.client.trim();
  const startDate = formatDate(project.start_date);
  const endDate = formatDate(project.end_date);
  const publishedDate = formatDate(project.published_at);
  const categoryName = project.category.name.trim();
  const galleryImages = project.cover_image
    ? project.images.filter(
        (image) => image.image !== project.cover_image?.image,
      )
    : project.images;

  return (
    <article className="flex-1">
      <header className="border-b border-line bg-white">
        <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="min-w-0">
            {categoryName ? (
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-primary">
                {categoryName}
              </p>
            ) : null}
            <h1 className="mt-3 text-balance text-4xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-5xl lg:text-6xl">
              {project.title}
            </h1>
            {summary ? (
              <p className="mt-5 whitespace-pre-line text-lg leading-8 text-ink-muted">
                {project.summary}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] ${PROJECT_STATUS_CLASSES[project.status]}`}
              >
                {PROJECT_STATUS_LABELS[project.status]}
              </span>
              {project.is_featured ? (
                <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-dark">
                  Featured
                </span>
              ) : null}
            </div>

            {location || client || startDate || endDate || project.progress_percent ? (
              <dl className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {location ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Location
                    </dt>
                    <dd className="mt-1 font-medium text-ink">{project.location}</dd>
                  </div>
                ) : null}
                {client ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Client
                    </dt>
                    <dd className="mt-1 font-medium text-ink">{project.client}</dd>
                  </div>
                ) : null}
                {startDate ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Start date
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      <time dateTime={project.start_date ?? undefined}>
                        {startDate}
                      </time>
                    </dd>
                  </div>
                ) : null}
                {endDate ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      End date
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      <time dateTime={project.end_date ?? undefined}>
                        {endDate}
                      </time>
                    </dd>
                  </div>
                ) : null}
                {project.progress_percent ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Progress
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {project.progress_percent}%
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </div>

          {project.cover_image ? (
            <ProjectImageFigure image={project.cover_image} preload />
          ) : null}
        </Container>
      </header>

      {description ? (
        <section
          aria-labelledby="project-description-heading"
          className="py-10 sm:py-14 lg:py-16"
        >
          <Container className="max-w-4xl">
            <h2
              id="project-description-heading"
              className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
            >
              Project description
            </h2>
            <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted sm:text-lg">
              {project.description}
            </p>
          </Container>
        </section>
      ) : null}

      {galleryImages.length > 0 ? (
        <section
          aria-labelledby="project-gallery-heading"
          className="border-t border-line bg-white py-10 sm:py-14 lg:py-16"
        >
          <Container>
            <h2
              id="project-gallery-heading"
              className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl"
            >
              Project images
            </h2>
            <ul
              role="list"
              className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {galleryImages.map((image, index) => (
                <li key={`${image.image}-${image.display_order}-${index}`}>
                  <ProjectImageFigure image={image} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {publishedDate ? (
        <Container className="pb-10 text-sm text-ink-muted">
          <p>
            Published{" "}
            <time dateTime={project.published_at ?? undefined}>
              {publishedDate}
            </time>
          </p>
        </Container>
      ) : null}
    </article>
  );
}
