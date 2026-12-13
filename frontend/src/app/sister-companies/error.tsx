"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function SisterCompaniesError({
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
      title="Sister companies unavailable"
      message="We could not load the sister companies right now. Please try again."
    />
  );
}
