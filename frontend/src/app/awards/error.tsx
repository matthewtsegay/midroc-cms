"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function AwardsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteErrorState
      error={error}
      retry={retry}
      title="Awards unavailable"
      message="We could not load the awards right now. Please try again."
    />
  );
}
