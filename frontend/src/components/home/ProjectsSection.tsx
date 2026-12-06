import type { ProjectList } from "@/lib/api/types";

import { ProjectCard } from "@/components/shared/ProjectCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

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
      className="bg-white py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <SectionHeading
          id="our-projects-heading"
          title="Our Projects"
          align="left"
        />

        <ul
          role="list"
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleProjects.map((project, index) => (
            <li key={`${project.slug}-${index}`} className="h-full">
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Button href="/projects" variant="primary" className="min-w-40">
            View All Projects
          </Button>
        </div>
      </Container>
    </section>
  );
}