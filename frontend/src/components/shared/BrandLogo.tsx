import Image from "next/image";

export function BrandLogo({
  alt,
  className = "",
  preload = false,
}: {
  alt: string;
  className?: string;
  preload?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-1.5 ${className}`.trim()}
    >
      <Image
        src="/midroc-investment-group-logo.jpg"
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
