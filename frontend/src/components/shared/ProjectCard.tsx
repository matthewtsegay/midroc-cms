import Image from "next/image";
import Link from "next/link";

import type { ProjectList, ProjectStatus } from "@/lib/api/types";

import { Card } from "@/components/ui/Card";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  SUSPENDED: "Suspended",
};

export const PROJECT_STATUS_CLASSES: Record<ProjectStatus, string> = {
  PLANNED: "bg-brand-gold-soft text-brand-dark",
  ONGOING: "bg-brand-primary-soft text-brand-primary",
  COMPLETED: "bg-[#e8f2ea] text-[#245c36]",
  SUSPENDED: "bg-[#f3eceb] text-[#7a3f36]",
};

export function ProjectCard({ project }: { project: ProjectList }) {
  const cover = project.cover_image;
  const location = project.location.trim();
  const category = project.category.name.trim();

  const card = (
    <Card className="relative flex h-full flex-col overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_24px_48px_rgba(21,57,47,0.18)] motion-reduce:transition-none group">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-primary-soft">
        {cover ? (
          <Image
            src={cover.image}
            alt={cover.alt_text.trim() || project.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.05] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.22),transparent_45%),linear-gradient(135deg,rgba(27,77,62,0.08),rgba(21,57,47,0.22))]" />
            <div className="absolute bottom-5 left-5 h-1 w-16 rounded-full bg-brand-gold" />
          </div>
        )}

        {/* Dark gradient overlay for text readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/40 to-transparent"
        />

        {/* Status badge on top */}
        <div className="absolute top-4 left-4 z-10">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] ${PROJECT_STATUS_CLASSES[project.status]}`}
          >
            {PROJECT_STATUS_LABELS[project.status]}
          </span>
        </div>

        {/* Category badge */}
        {category ? (
          <div className="absolute top-4 right-4 z-10">
            <span className="inline-flex items-center rounded-full bg-white/90 backdrop-blur-sm px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
              {category}
            </span>
          </div>
        ) : null}

        {/* Project info overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <h3 className="text-xl font-semibold leading-snug tracking-tight text-white">
            {project.title}
          </h3>
          {location ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-white/90">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-3.5 w-3.5 shrink-0"
              >
                <path
                  d="M10 2a6 6 0 0 1 6 6c0 5.25-6 11-6 11S4 13.25 4 8a6 6 0 0 1 6-6Zm0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {location}
            </p>
          ) : null}
        </div>
      </div>

      {/* Subtle card footer for additional context */}
      <div className="flex flex-1 flex-col p-5 pt-0">
        {project.summary.trim() ? (
          <p className="line-clamp-3 text-sm leading-6 text-ink-muted">
            {project.summary}
          </p>
        ) : (
          <div className="flex-1" />
        )}
      </div>
    </Card>
  );

  return project.slug.trim() ? (
    <Link
      href={`/projects/${encodeURIComponent(project.slug)}`}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {card}
    </Link>
  ) : (
    card
  );
}