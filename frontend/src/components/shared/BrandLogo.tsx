import Image from "next/image";

const LOGO_SOURCES = {
  color: "/midroc-investment-group-logo.jpg",
  white: "/midroc-investment-group-logo-white.png",
} as const;

export function BrandLogo({
  alt,
  className = "",
  preload = false,
  variant = "color",
}: {
  alt: string;
  className?: string;
  preload?: boolean;
  /** `white` uses the derived transparent white logo for dark hero backgrounds. */
  variant?: "color" | "white";
}) {
  const isWhite = variant === "white";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${
        isWhite ? "bg-transparent p-0" : "rounded-md bg-white p-1.5"
      } ${className}`.trim()}
    >
      <Image
        src={LOGO_SOURCES[variant]}
        alt={alt}
        width={1080}
        height={299}
        sizes="(min-width: 640px) 220px, 160px"
        preload={preload}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
