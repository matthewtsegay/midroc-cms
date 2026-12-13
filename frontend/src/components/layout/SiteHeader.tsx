import { getDjangoAdminUrl } from "@/lib/api/env";
import { getHomePage } from "@/lib/api/home";
import { getMainNavigation } from "@/lib/api/navigation";

import { SiteHeaderShell } from "./SiteHeaderShell";

export { SiteHeaderView } from "./SiteHeaderView";
export type { SiteHeaderViewProps } from "./SiteHeaderView";
export { SiteHeaderFallback } from "./SiteHeaderFallback";

/**
 * Async chrome shell. The homepage and navigation reads are request-memoized,
 * so this does not create extra API requests for the homepage or footer.
 */
export async function SiteHeader() {
  const [homeResult, navigationResult] = await Promise.allSettled([
    getHomePage(),
    getMainNavigation(),
  ]);

  let staffLoginHref: string | undefined;
  try {
    staffLoginHref = getDjangoAdminUrl();
  } catch {
    staffLoginHref = undefined;
  }

  return (
    <SiteHeaderShell
      siteProfile={
        homeResult.status === "fulfilled"
          ? homeResult.value.site_profile
          : null
      }
      items={
        navigationResult.status === "fulfilled"
          ? navigationResult.value.items
          : []
      }
      navigationFailed={navigationResult.status === "rejected"}
      staffLoginHref={staffLoginHref}
    />
  );
}
