import type { ProjectList } from "@/lib/api/types";

import { ProjectCard } from "@/components/shared/ProjectCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Featured projects. Cards are semantic, non-interactive content until the
 * project detail route is implemented in a later stage.
 */
export function ProjectsShowcase({ projects }: { projects: ProjectList[] }) {
  if (projects.length === 0) {
    return null;
  }

  const visibleProjects = projects.slice(0, 6);

  return (
    <section
      id="featured-projects"
      aria-labelledby="featured-projects-heading"
      className="bg-surface py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <SectionHeading
          id="featured-projects-heading"
          title="Featured Projects"
        />

        <ul
          role="list"
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleProjects.map((project, index) => (
            <li key={`${project.slug}-${index}`} className="h-full">
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>

        <div className="mt-8 flex justify-center">
          <Button href="/projects" variant="primary">
            View All Projects
          </Button>
        </div>
      </Container>
    </section>
  );
}
