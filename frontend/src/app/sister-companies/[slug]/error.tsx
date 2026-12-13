"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function SisterCompanyError({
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
      title="Sister company unavailable"
      message="We could not load this sister company right now. Please try again."
    />
  );
}
