import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16">
      <div className="rounded-[20px] border border-line/60 bg-white p-8 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-10">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-dark">
          Not found
        </h2>
        <p className="mt-3 max-w-xl text-ink-muted">
          Could not find the requested resource.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 w-fit items-center rounded-xl bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}
