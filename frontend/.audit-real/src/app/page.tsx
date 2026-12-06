import { AboutTeaser } from "@/components/home/AboutTeaser";
import { CoreValuesSection } from "@/components/home/CoreValuesSection";
import { HeroSlider } from "@/components/home/HeroSlider";
import { LatestNewsSection } from "@/components/home/LatestNewsSection";
import { ProjectsShowcase } from "@/components/home/ProjectsShowcase";
import { getHomePage } from "@/lib/api/home";

/**
 * Corporate homepage. The single homepage aggregate read is request-memoized
 * and shared with the header and footer.
 */
export default async function Home() {
  const home = await getHomePage();

  return (
    <>
      <HeroSlider
        slides={home.hero_slides}
        siteProfile={home.site_profile}
      />
      <AboutTeaser teaser={home.about_teaser} />
      <CoreValuesSection values={home.core_values} />
      <ProjectsShowcase projects={home.featured_projects} />
      <LatestNewsSection articles={home.latest_news} />
    </>
  );
}
