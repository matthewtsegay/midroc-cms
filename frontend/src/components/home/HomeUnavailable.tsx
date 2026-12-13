"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Container } from "@/components/ui/Container";

function formatCooldown(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1_000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return minutes > 0
    ? `${minutes}m ${remainingSeconds}s`
    : `${seconds}s`;
}

export function HomeUnavailable({
  retryAfterMs,
}: {
  retryAfterMs: number;
}) {
  const router = useRouter();
  const [remainingMs, setRemainingMs] = useState(retryAfterMs);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (retryAfterMs <= 0) {
      return;
    }

    const retryAt = Date.now() + retryAfterMs;
    const getRemaining = () => Math.max(0, retryAt - Date.now());
    const intervalId = window.setInterval(() => {
      const remaining = getRemaining();
      setRemainingMs(remaining);
      if (remaining === 0) {
        window.clearInterval(intervalId);
      }
    }, 1_000);

    return () => window.clearInterval(intervalId);
  }, [retryAfterMs]);

  const isCoolingDown = remainingMs > 0;

  return (
    <Container className="flex flex-1 items-center py-16 sm:py-20">
      <section
        role="alert"
        className="mx-auto w-full max-w-3xl rounded-[20px] border border-line/60 bg-white p-8 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-10"
      >
        <h1 className="text-3xl font-semibold tracking-tight text-brand-dark">
          The homepage is temporarily unavailable
        </h1>
        <p className="mt-4 leading-7 text-ink-muted">
          We are receiving too many requests right now. Please wait before
          trying again.
        </p>
        {isCoolingDown ? (
          <p className="mt-3 text-sm text-ink-muted" aria-live="polite">
            Retry available in {formatCooldown(remainingMs)}.
          </p>
        ) : null}
        <button
          type="button"
          disabled={isCoolingDown || isRefreshing}
          onClick={() => {
            setIsRefreshing(true);
            router.refresh();
          }}
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRefreshing ? "Retrying..." : "Try again"}
        </button>
      </section>
    </Container>
  );
}
