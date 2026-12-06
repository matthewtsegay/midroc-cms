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

  const card = (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-brand-primary-soft">
        {cover ? (
          <Image
            src={cover.image}
            alt={cover.alt_text.trim()}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.22),transparent_45%),linear-gradient(135deg,rgba(27,77,62,0.08),rgba(21,57,47,0.22))]" />
            <div className="absolute bottom-5 left-5 h-1 w-16 rounded-full bg-brand-gold" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2">
          {project.category.name.trim() ? (
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
              {project.category.name}
            </span>
          ) : null}
          <span
            className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] ${PROJECT_STATUS_CLASSES[project.status]}`}
          >
            {PROJECT_STATUS_LABELS[project.status]}
          </span>
        </div>

        <h3 className="mt-4 text-xl font-semibold leading-snug tracking-tight text-brand-dark">
          {project.title}
        </h3>

        {location ? (
          <p className="mt-2 text-sm font-medium text-ink-muted">{location}</p>
        ) : null}

        {project.summary.trim() ? (
          <p className="mt-4 line-clamp-4 text-sm leading-6 text-ink-muted">
            {project.summary}
          </p>
        ) : null}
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
