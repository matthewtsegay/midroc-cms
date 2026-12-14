import Link from "next/link";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";

export default function ProjectNotFound() {
  return (
    <InnerPageLayout
      title="Project Not Found"
      breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Not Found" }]}
    >
      <Container>
        <section className="mx-auto max-w-3xl rounded-[28px] border border-neutral-200/70 bg-white p-8 text-center shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">
            Project unavailable
          </p>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl">
            We couldn&apos;t find that project
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#4B5550]">
            The project you&apos;re looking for may have been removed, renamed, or the link may be
            incorrect.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#143D29] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#165341] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2"
            >
              View All Projects
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-neutral-200 px-6 py-2.5 text-sm font-semibold text-[#143D29] transition-colors hover:border-[#143D29]/30 hover:bg-[#F8F9F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-2"
            >
              Go to Home
            </Link>
          </div>
        </section>
      </Container>
    </InnerPageLayout>
  );
}
