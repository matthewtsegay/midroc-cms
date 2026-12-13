import Image from "next/image";
import Link from "next/link";

import type { ProjectList, ProjectStatus } from "@/lib/api/types";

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
  const summary = project.summary.trim();
  const slug = project.slug.trim();
  const href = slug ? `/projects/${encodeURIComponent(slug)}` : null;
  const imageAlt = cover?.alt_text.trim() || project.title;

  const content = (
    <article className="group relative flex h-[380px] flex-col overflow-hidden rounded-2xl bg-brand-primary-soft shadow-[0_10px_30px_rgba(16,42,67,0.12)] ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-[0_20px_45px_rgba(16,42,67,0.2)] sm:h-[420px]">
      {cover ? (
        <Image
          src={cover.image}
          alt={imageAlt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.28),transparent_45%),linear-gradient(145deg,#1b4d3e_0%,#102a43_100%)]" />
          <div className="absolute bottom-8 left-8 h-1 w-16 rounded-full bg-brand-gold" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
      />

      <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8">
        <h3 className="text-2xl font-bold leading-tight tracking-tight text-white md:text-3xl">
          {project.title}
        </h3>

        {summary ? (
          <p className="mt-3 line-clamp-3 max-w-[36ch] text-sm leading-6 text-white/90 md:text-base">
            {summary}
          </p>
        ) : null}

        {href ? (
          <span className="mt-5 inline-flex items-center gap-2 self-start text-sm font-semibold text-white md:text-base">
            <span className="underline decoration-[#D9A826] underline-offset-4 transition-[text-decoration-color,transform] duration-300 group-hover:decoration-[#D9A826] group-hover:translate-x-0.5">
              Read More
            </span>
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5">
              ↗
            </span>
          </span>
        ) : null}
      </div>
    </article>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label={`Read more about ${project.title}`}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {content}
    </Link>
  );
}