import type { ProjectList } from "@/lib/api/types";

import { ProjectCard } from "@/components/shared/ProjectCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function ProjectsShowcase({ projects }: { projects: ProjectList[] }) {
  const visibleProjects = projects.slice(0, 6);

  return (
    <section
      id="featured-projects"
      aria-labelledby="featured-projects-heading"
      className="bg-white py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <SectionHeading
          id="featured-projects-heading"
          title="Featured Projects"
        />

        {visibleProjects.length > 0 ? (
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
        ) : (
          <p className="mt-8 text-center text-sm text-ink-muted">
            No featured projects are available right now.
          </p>
        )}

        <div className="mt-10 flex justify-center">
          <Button href="/projects" variant="primary">
            View All Projects
          </Button>
        </div>
      </Container>
    </section>
  );
}