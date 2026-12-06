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
      className={`rounded-2xl border border-line bg-surface-raised shadow-[0_1px_2px_rgba(21,57,47,0.04)] ${className}`.trim()}
    >
      {children}
    </div>
  );
}
