"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-6 py-16 font-sans">
        <h2 className="text-2xl font-semibold tracking-tight">
          Something went wrong
        </h2>
        <p className="mt-3 text-neutral-600">
          The application encountered an unexpected error.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
