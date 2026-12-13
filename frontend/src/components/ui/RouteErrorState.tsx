"use client";

import { useEffect } from "react";

import { Container } from "@/components/ui/Container";

type RouteErrorStateProps = {
  error: unknown;
  retry: () => void;
  title: string;
  message: string;
};

/**
 * Branded route error boundary used by the corporate section routes.
 * Raw error text is never rendered; only an optional error digest is shown.
 */
export function RouteErrorState({
  error,
  retry,
  title,
  message,
}: RouteErrorStateProps) {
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
    <div className="flex-1">
      <Container className="py-16 sm:py-20">
        <section
          role="alert"
          className="mx-auto max-w-3xl rounded-[20px] border border-line/60 bg-white p-8 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-10"
        >
          <h1 className="text-3xl font-semibold tracking-tight text-brand-dark">
            {title}
          </h1>
          <p className="mt-4 leading-7 text-ink-muted">{message}</p>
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
        </section>
      </Container>
    </div>
  );
}
