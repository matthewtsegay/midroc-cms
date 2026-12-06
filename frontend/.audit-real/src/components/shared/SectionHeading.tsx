import type { ReactNode } from "react";

type SectionHeadingProps = {
  title: ReactNode;
  description?: string | null;
  level?: 2 | 3;
  id?: string;
  align?: "left" | "center";
  className?: string;
};

export function SectionHeading({
  title,
  description,
  level = 2,
  id,
  align = "left",
  className = "",
}: SectionHeadingProps) {
  const alignment =
    align === "center"
      ? "items-center text-center"
      : "items-start text-left";
  const headingClasses =
    "max-w-3xl font-semibold tracking-[-0.03em] text-brand-dark text-balance text-3xl leading-tight sm:text-4xl lg:text-[2.65rem]";

  return (
    <div className={`flex flex-col gap-4 ${alignment} ${className}`.trim()}>
      <span aria-hidden="true" className="h-1 w-12 rounded-full bg-brand-gold" />
      {level === 3 ? (
        <h3 id={id} className={headingClasses}>
          {title}
        </h3>
      ) : (
        <h2 id={id} className={headingClasses}>
          {title}
        </h2>
      )}
      {description?.trim() ? (
        <p className="max-w-2xl text-base leading-7 text-ink-muted sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}
