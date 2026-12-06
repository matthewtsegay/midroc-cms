import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16">
      <h2 className="text-2xl font-semibold tracking-tight">Not found</h2>
      <p className="mt-3 max-w-xl text-foreground/70">
        Could not find the requested resource.
      </p>
      <Link
        href="/"
        className="mt-6 w-fit text-sm font-medium text-foreground underline underline-offset-4"
      >
        Return home
      </Link>
    </div>
  );
}
