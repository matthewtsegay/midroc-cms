"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16">
      <h2 className="text-2xl font-semibold tracking-tight">
        Something went wrong
      </h2>
      <p className="mt-3 max-w-xl text-foreground/70">
        An unexpected error occurred. Please try again.
      </p>
      {digest ? (
        <p className="mt-2 text-sm text-foreground/50">
          Error reference: {digest}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 w-fit rounded-md bg-foreground px-4 py-2 text-sm text-background"
      >
        Try again
      </button>
    </div>
  );
}
