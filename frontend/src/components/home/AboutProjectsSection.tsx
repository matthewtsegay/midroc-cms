import Image from "next/image";
import Link from "next/link";

import type { HomeAboutTeaser, ProjectList } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

function getSafeHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) {
    return href;
  }

  try {
    const url = new URL(href);
    return url.hostname && ["http:", "https:"].includes(url.protocol)
      ? href
      : null;
  } catch {
    return null;
  }
}

/**
 * Two-column About Us and Our Projects section.
 * Left column: About Us (4-5 columns equivalent) with Read More link.
 * Right column: Our Projects (7-8 columns equivalent) with 2x2 image grid.
 * Uses actual API data from Django.
 */
export function AboutProjectsSection({
  teaser,
  projects,
}: {
  teaser: HomeAboutTeaser | null;
  projects: ProjectList[];
}) {
  const aboutHref = teaser ? getSafeHref(teaser.href) : null;
  const hasAboutContent = teaser && (teaser.title.trim() || teaser.introduction.trim());
  const visibleProjects = projects.filter((p) => p.is_featured && p.published_at).slice(0, 4);

  if (!hasAboutContent && visibleProjects.length === 0) {
    return null;
  }

  return (
    <section
      id="about-projects"
      className="bg-white py-16 sm:py-20 lg:py-24"
    >
      <Container className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left column - About Us (4-5 columns equivalent) */}
        {hasAboutContent && (
          <div className="lg:col-span-5">
            <SectionHeading
              id="about-us-heading"
              title={teaser!.title}
              className="max-w-full"
            />

            {teaser!.introduction.trim() ? (
              <p className="mt-6 text-base leading-8 text-ink-muted sm:text-lg">
                {teaser!.introduction}
              </p>
            ) : null}

            {aboutHref ? (
              <Button
                href={aboutHref}
                variant="primary"
                className="mt-8 min-w-40"
              >
                Read More
              </Button>
            ) : null}
          </div>
        )}

        {/* Right column - Our Projects (7-8 columns equivalent) */}
        {visibleProjects.length > 0 && (
          <div className="lg:col-span-7">
            <SectionHeading
              id="our-projects-heading"
              title="Our Projects"
              className="max-w-full"
            />

            <ul
              role="list"
              className="mt-8 grid gap-4 sm:grid-cols-2"
            >
              {visibleProjects.map((project, index) => (
                <li key={`${project.slug}-${index}`}>
                  <ProjectImageCard project={project} />
                </li>
              ))}
            </ul>

            <div className="mt-8 flex justify-center">
              <Button href="/projects" variant="primary">
                View All Projects
              </Button>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}

function ProjectImageCard({ project }: { project: ProjectList }) {
  const cover = project.cover_image;
  const hasCover = cover && cover.image.trim().length > 0;

  return (
    <Link
      href={`/projects/${encodeURIComponent(project.slug)}`}
      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
      aria-label={`View project: ${project.title}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line/80 bg-brand-primary-soft">
        {hasCover ? (
          <Image
            src={cover.image}
            alt={cover.alt_text.trim() || project.title}
            fill
            sizes="(min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,162,39,0.22),transparent_45%),linear-gradient(135deg,rgba(27,77,62,0.08),rgba(21,57,47,0.22))]" />
            <div className="absolute bottom-5 left-5 h-1 w-16 rounded-full bg-brand-gold" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-brand-dark/80 via-brand-dark/20 to-transparent"
        />

        <div className="absolute inset-0 flex items-end p-5">
          <div className="w-full">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-gold">
              {project.category.name.trim() || "Project"}
            </p>
            <h3 className="mt-1 text-xl font-semibold leading-snug tracking-tight text-white">
              {project.title}
            </h3>
            {project.location.trim() ? (
              <p className="mt-1 text-sm font-medium text-white/80">
                {project.location}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}