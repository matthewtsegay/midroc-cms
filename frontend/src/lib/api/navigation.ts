import { cache } from "react";

import { apiGet } from "./client";
import type { NavigationMenu } from "./types";

/** Request-scoped reader for the main navigation menu. */
export const getMainNavigation = cache(
  async (): Promise<NavigationMenu> =>
    apiGet<NavigationMenu>("/v1/navigation/main/"),
);
