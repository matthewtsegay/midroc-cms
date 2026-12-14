"use client";

import { Card } from "@/components/ui/Card";

export function ProjectsLoadingSkeleton() {
  return (
    <div className="bg-[#F8F9F7] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header skeleton */}
        <div className="rounded-[28px] border border-neutral-200/70 bg-white p-5 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-6 animate-pulse">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="h-5 w-48 bg-neutral-200 rounded" />
              <div className="h-8 w-64 bg-neutral-200 rounded" />
              <div className="h-5 w-80 bg-neutral-200 rounded" />
            </div>
            <div className="h-5 w-32 bg-neutral-200 rounded" />
          </div>

          {/* Filter tabs skeleton */}
          <div className="mt-6 border-t border-neutral-200/70 pt-5">
            <div className="flex flex-wrap gap-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
              ))}
            </div>
          </div>
        </div>

        {/* Featured projects skeleton */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2 animate-pulse">
          {[0, 1].map((i) => (
            <div key={i} className="relative overflow-hidden rounded-[28px] border border-neutral-200/70 bg-[#0C1511] shadow-[0_2px_14px_rgba(12,21,17,0.04)]">
              <div className="absolute inset-0 bg-neutral-200" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C1511]/85 via-[#0C1511]/35 to-transparent" />
              <div className="relative flex min-h-[320px] flex-col justify-end p-7 sm:p-8">
                <div className="h-5 w-24 bg-white/30 rounded" />
                <div className="mt-2 h-8 w-48 bg-white/30" />
                <div className="mt-3 h-4 w-64 bg-white/30" />
              </div>
            </div>
          ))}
        </div>

        {/* Project cards skeleton */}
        <ul role="list" className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <li key={i} className="h-full">
              <div className="group relative flex h-[380px] flex-col overflow-hidden rounded-2xl bg-brand-primary-soft shadow-[0_10px_30px_rgba(16,42,67,0.12)] ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-[0_20px_45px_rgba(16,42,67,0.2)] sm:h-[420px]">
                <div className="absolute inset-0 h-full w-full bg-neutral-200" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8">
                  <div className="h-8 w-48 bg-white/30 rounded" />
                  <div className="mt-3 h-4 w-60 bg-white/30" />
                  <div className="mt-5 h-4 w-32 bg-white/30 self-start" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ProjectsEmptySkeleton() {
  return (
    <div className="mt-8 rounded-[28px] border border-neutral-200/70 bg-white p-10 text-center shadow-[0_2px_14px_rgba(12,21,17,0.02)] animate-pulse">
      <div className="h-8 w-48 bg-neutral-200 rounded mx-auto" />
      <div className="mt-2 h-4 w-64 bg-neutral-200 rounded mx-auto" />
    </div>
  );
}

export function ProjectsHeaderSkeleton() {
  return (
    <div className="rounded-[28px] border border-neutral-200/70 bg-white p-5 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-6 animate-pulse">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="h-5 w-48 bg-neutral-200 rounded" />
          <div className="h-8 w-64 bg-neutral-200 rounded" />
          <div className="h-5 w-80 bg-neutral-200 rounded" />
        </div>
        <div className="h-5 w-32 bg-neutral-200 rounded" />
      </div>

      <div className="mt-6 border-t border-neutral-200/70 pt-5">
        <div className="flex flex-wrap gap-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-10 w-24 bg-neutral-200 rounded-full" />
          ))}
        </div>
      </div>
    </div>
  );
}