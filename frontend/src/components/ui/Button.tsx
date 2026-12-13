import Link from "next/link";
import type { ReactNode, CSSProperties } from "react";

type ButtonVariant = "primary" | "gold" | "outline" | "light";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-primary text-white hover:bg-brand-forest-dark focus-visible:ring-brand-gold focus-visible:ring-offset-2",
  gold: "bg-brand-gold text-brand-dark hover:bg-brand-gold-dark focus-visible:ring-brand-gold focus-visible:ring-offset-2",
  outline:
    "border border-brand-primary/30 bg-transparent text-brand-primary hover:border-brand-primary hover:bg-brand-primary-soft hover:text-brand-forest-dark focus-visible:ring-brand-gold focus-visible:ring-offset-2",
  light:
    "border border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-brand-forest hover:border-brand-forest focus-visible:ring-brand-gold focus-visible:ring-offset-2",
};

type ButtonProps = {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  openInNewTab?: boolean;
  className?: string;
  style?: CSSProperties;
};

const BASE_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold tracking-wide transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function isAbsoluteHref(href: string): boolean {
  return /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href);
}

export function Button({
  href,
  children,
  variant = "primary",
  openInNewTab = false,
  className = "",
  style,
}: ButtonProps) {
  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`.trim();

  if (isAbsoluteHref(href)) {
    return (
      <a
        href={href}
        target={openInNewTab ? "_blank" : undefined}
        rel={openInNewTab ? "noopener noreferrer" : undefined}
        className={classes}
        style={style}
      >
        {children}
        {openInNewTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} style={style}>
      {children}
    </Link>
  );
}
