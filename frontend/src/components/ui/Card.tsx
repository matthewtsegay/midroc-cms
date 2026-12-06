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
      className={`rounded-xl border border-line/80 bg-surface-raised shadow-[0_8px_24px_rgba(21,57,47,0.06)] ${className}`.trim()}
    >
      {children}
    </div>
  );
}
