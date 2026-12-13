import type { ProjectList } from "@/lib/api/types";

import Link from "next/link";

import { ProjectCard } from "@/components/shared/ProjectCard";
import { Container } from "@/components/ui/Container";
import { ScrollRevealList } from "@/components/ui/ScrollRevealList";
import { revealItemClassName, revealItemStyle } from "@/components/ui/scroll-reveal";

/**
 * Our Projects section - standalone section after About Us.
 * Displays eligible published projects in a card grid layout.
 */
export function ProjectsSection({ projects }: { projects: ProjectList[] }) {
  // Filter for featured and published projects
  const visibleProjects = projects
    .filter((p) => p.is_featured && p.published_at)
    .slice(0, 6);

  if (visibleProjects.length === 0) {
    return null;
  }

  return (
    <section
      id="our-projects"
      aria-labelledby="our-projects-heading"
      className="bg-background py-10 sm:py-14 lg:py-16"
    >
      <Container className="px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span aria-hidden="true" className="mb-4 block h-1 w-14 rounded-full bg-brand-gold" />
            <h2
              id="our-projects-heading"
              className="text-3xl font-semibold tracking-[-0.03em] text-[#0C1511] sm:text-4xl lg:text-[2.75rem]"
            >
              Our Projects
            </h2>
          </div>

          <Link
            href="/projects"
            className="inline-flex w-fit items-center text-sm font-medium text-[#143D29] underline decoration-[#143D29]/30 underline-offset-4 transition-colors hover:text-[#0C1511] hover:decoration-[#143D29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:text-base"
          >
            View All Projects
          </Link>
        </div>

        <ScrollRevealList
          role="list"
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
          staggerMs={120}
          y={45}
          durationMs={600}
        >
          {visibleProjects.map((project, index) => (
            <li
              key={`${project.slug}-${index}`}
              data-revealed="true"
              className={revealItemClassName}
              style={revealItemStyle(index, 120, 600)}
            >
              <ProjectCard project={project} />
            </li>
          ))}
        </ScrollRevealList>
      </Container>
    </section>
  );
}