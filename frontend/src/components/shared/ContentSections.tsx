import Image from "next/image";

import type { ContentSection, ContentSectionImage } from "@/lib/api/types";

type ContentSectionsProps = {
  sections: readonly ContentSection[];
  /** Prefix for generated section heading ids, e.g. `cms-section-heading`. */
  idPrefix: string;
};

function normalizeImages(section: ContentSection): ContentSectionImage[] {
  const hasUsableAlt = (value: string | null | undefined) => Boolean(value?.trim());
  if (Array.isArray(section.images) && section.images.length > 0) {
    return section.images.filter(
      (item) => Boolean(item.image?.trim()) && hasUsableAlt(item.image_alt),
    );
  }
  if (section.image?.trim() && hasUsableAlt(section.image_alt)) {
    return [
      {
        image: section.image,
        image_alt: section.image_alt ?? "",
        caption: "",
        display_order: section.display_order ?? 0,
      },
    ];
  }
  return [];
}

function RichTextBody({ html, className }: { html: string; className?: string }) {
  // Backend sanitizes rich-text HTML (allowlisted tags/attrs/protocols).
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function SectionHeading({ id, heading, index }: { id: string; heading: string; index: number }) {
  return (
    <div className="flex items-start gap-4">
      <span
        aria-hidden="true"
        className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-sm font-semibold text-brand-dark ring-1 ring-brand-gold/30"
      >
        {index + 1}
      </span>
      <div className="min-w-0">
        <h2
          id={id}
          className="text-2xl font-semibold leading-tight tracking-tight text-brand-dark sm:text-3xl"
        >
          {heading}
        </h2>
        <div className="mt-3 h-1 w-16 rounded-full bg-brand-gold" aria-hidden="true" />
      </div>
    </div>
  );
}

function ImageTile({
  image,
  className = "",
  sizes,
  priority = false,
}: {
  image: ContentSectionImage;
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <figure className={`group overflow-hidden rounded-2xl border border-neutral-200/80 bg-surface shadow-xs sm:rounded-3xl ${className}`.trim()}>
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={image.image}
          alt={image.image_alt?.trim() || ""}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.02] motion-reduce:transition-none"
          priority={priority}
        />
      </div>
      {image.caption?.trim() ? (
        <figcaption className="border-t border-line/60 bg-white px-4 py-3 text-sm leading-6 text-ink-muted">
          {image.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

function ImageGrid({
  images,
}: {
  images: ContentSectionImage[];
}) {
  if (images.length === 0) return null;

  // 1 image: single medium/large visual
  if (images.length === 1) {
    return (
      <div className="w-full">
        <ImageTile image={images[0]} sizes="(min-width: 1024px) 42vw, 100vw" />
      </div>
    );
  }

  // 2 images: balanced two-up
  if (images.length === 2) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {images.map((img, i) => (
          <ImageTile key={`${img.display_order}-${i}`} image={img} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw" />
        ))}
      </div>
    );
  }

  // 3 images: balanced mosaic (one larger + two)
  if (images.length === 3) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageTile
          image={images[0]}
          className="sm:row-span-2 [&_.relative]:sm:aspect-auto [&_.relative]:sm:h-full [&_.relative]:sm:min-h-[320px]"
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw"
        />
        <ImageTile image={images[1]} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw" />
        <ImageTile image={images[2]} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw" />
      </div>
    );
  }

  // 4+ images: show all. For 4 use a clean 2x2. For more, keep a consistent grid.
  const gridClass =
    images.length === 4
      ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
      : "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

  return (
    <div className={gridClass}>
      {images.map((img, i) => (
        <ImageTile
          key={`${img.display_order}-${i}`}
          image={img}
          sizes={images.length === 4
            ? "(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw"
            : "(min-width: 1280px) 14vw, (min-width: 640px) 45vw, 100vw"}
        />
      ))}
    </div>
  );
}

function ContentSectionCard({
  section,
  index,
  idPrefix,
}: {
  section: ContentSection;
  index: number;
  idPrefix: string;
}) {
  const heading = section.heading.trim();
  const body = section.body.trim();
  const allImages = section.layout_type === "TEXT_ONLY" ? [] : normalizeImages(section);

  if (!heading && !body && allImages.length === 0) {
    return null;
  }

  const headingId = `${idPrefix}-${index}`;
  const textBlock = (
    <div className="min-w-0">
      {heading ? <SectionHeading id={headingId} heading={section.heading} index={index} /> : null}
      {body ? (
        <RichTextBody
          html={section.body}
          className={`cms-richtext max-w-none text-base leading-8 text-ink-muted sm:text-lg [&_p]:mb-4 [&_p:last-child]:mb-0 [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-tight [&_h2]:text-brand-dark [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-tight [&_h3]:text-brand-dark [&_h4]:mb-2 [&_h4]:mt-4 [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:text-brand-dark [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1.5 [&_a]:font-medium [&_a]:text-brand-primary [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-brand-dark [&_blockquote]:my-5 [&_blockquote]:border-l-4 [&_blockquote]:border-brand-gold/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-ink ${heading ? "mt-6" : ""}`}
        />
      ) : null}
    </div>
  );

  const imagesBlock = allImages.length > 0 ? <ImageGrid images={allImages} /> : null;
  const isTwoColumnLayout =
    section.layout_type === "IMAGE_LEFT" ||
    section.layout_type === "IMAGE_RIGHT" ||
    section.layout_type === "TWO_COLUMNS";

  // TEXT_ONLY or no images: single comfortable reading column (still in a card)
  if (section.layout_type === "TEXT_ONLY" || !imagesBlock) {
    return (
      <section
        aria-labelledby={heading ? headingId : undefined}
        className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
      >
        <div className={section.layout_type === "TEXT_ONLY" ? "mx-auto max-w-4xl" : "max-w-5xl"}>
          {textBlock}
        </div>
      </section>
    );
  }

  // FULL_WIDTH: content stacked but image grid uses full container width attractively
  if (section.layout_type === "FULL_WIDTH" || !isTwoColumnLayout) {
    return (
      <section
        aria-labelledby={heading ? headingId : undefined}
        className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
      >
        <div className="mx-auto max-w-4xl">{textBlock}</div>
        <div className="mt-8 lg:mt-10">{imagesBlock}</div>
      </section>
    );
  }

  // IMAGE_LEFT / IMAGE_RIGHT / TWO_COLUMNS: balanced two-column layout
  const imageFirst = section.layout_type === "IMAGE_LEFT";
  return (
    <section
      aria-labelledby={heading ? headingId : undefined}
      className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
    >
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12 xl:gap-14">
        <div className={imageFirst ? "order-2 lg:order-1" : "order-2 lg:order-2"}>
          {imagesBlock}
        </div>
        <div className={imageFirst ? "order-1 lg:order-2" : "order-1 lg:order-1"}>
          {textBlock}
        </div>
      </div>
    </section>
  );
}

/**
 * Renders CMS page sections in backend order, using each section's layout_type.
 * Supports multiple images per section and safe rich-text body content.
 */
export function ContentSections({ sections, idPrefix }: ContentSectionsProps) {
  return (
    <>
      {sections.map((section, index) => (
        <ContentSectionCard
          key={`${section.display_order}-${index}`}
          section={section}
          index={index}
          idPrefix={idPrefix}
        />
      ))}
    </>
  );
}


