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
      <div className="rounded-[20px] border border-line/60 bg-white p-8 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-10">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-dark">
          Something went wrong
        </h2>
        <p className="mt-3 max-w-xl text-ink-muted">
          An unexpected error occurred. Please try again.
        </p>
        {digest ? (
          <p className="mt-2 text-sm text-ink-muted/70">
            Error reference: {digest}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
