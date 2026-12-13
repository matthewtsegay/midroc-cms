import { AboutUsSection } from "@/components/home/AboutUsSection";
import { CoreValuesSection } from "@/components/home/CoreValuesSection";
import { HeroSlider } from "@/components/home/HeroSlider";
import { LatestNewsSection } from "@/components/home/LatestNewsSection";
import { ParallaxDivider } from "@/components/home/ParallaxDivider";
import { ProjectsSection } from "@/components/home/ProjectsSection";
import { SloganBanner } from "@/components/home/SloganBanner";
import { HomeUnavailable } from "@/components/home/HomeUnavailable";
import type { HomeResponse } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { getHomePage } from "@/lib/api/home";
import { getLatestNewsWithMedia } from "@/lib/api/news";

const DEFAULT_RATE_LIMIT_RETRY_MS = 30_000;

/**
 * Corporate homepage. The single homepage aggregate read is request-memoized
 * and shared with the header and footer.
 * Section order:
 * 1. HeroSlider
 * 2. SloganBanner
 * 3. AboutUsSection
 * 4. ProjectsSection
 * 5. ParallaxDivider
 * 6. CoreValuesSection
 * 7. LatestNewsSection
 */
export default async function Home() {
  let home: HomeResponse;
  try {
    home = await getHomePage();
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.category === "http" &&
      error.status === 429
    ) {
      return (
        <HomeUnavailable
          retryAfterMs={error.retryAfterMs ?? DEFAULT_RATE_LIMIT_RETRY_MS}
        />
      );
    }
    throw error;
  }

  const latestNews = await getLatestNewsWithMedia(4);

  return (
    <>
      <HeroSlider
        slides={home.hero_slides}
        siteProfile={home.site_profile}
      />
      <SloganBanner />
      <AboutUsSection teaser={home.about_teaser} />
      <ProjectsSection projects={home.featured_projects} />
      <ParallaxDivider
        heroSlides={home.hero_slides}
        projects={home.featured_projects}
      />
      <CoreValuesSection values={home.core_values} />
      <LatestNewsSection articles={latestNews} />
    </>
  );
}