import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-line/60 bg-surface-raised shadow-[0_4px_20px_rgba(15,23,42,0.05)] ${className}`.trim()}
    >
      {children}
    </div>
  );
}
