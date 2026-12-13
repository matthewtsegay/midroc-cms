import type { CoreValue } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { ValueCard } from "@/components/shared/ValueCard";
import { Container } from "@/components/ui/Container";
import { ScrollRevealList } from "@/components/ui/ScrollRevealList";
import { revealItemClassName, revealItemStyle } from "@/components/ui/scroll-reveal";

/** Renders every API-returned core value; `icon` is intentionally ignored. */
export function CoreValuesSection({ values }: { values: CoreValue[] }) {
  if (values.length === 0) {
    return null;
  }

  const orderedValues = [...values].sort(
    (first, second) => first.display_order - second.display_order,
  );

  return (
    <section
      id="core-values"
      aria-labelledby="core-values-heading"
      className="bg-background py-10 sm:py-14 lg:py-16"
    >
      <Container className="px-4 sm:px-6">
        <SectionHeading
          id="core-values-heading"
          title="Core Values"
        />

        <ScrollRevealList
          role="list"
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
          staggerMs={120}
          y={28}
          durationMs={600}
        >
          {orderedValues.map((value, index) => (
            <li
              key={`${value.slug}-${index}`}
              data-revealed="true"
              className={revealItemClassName}
              style={revealItemStyle(index, 120, 600)}
            >
              <ValueCard value={value} />
            </li>
          ))}
        </ScrollRevealList>
      </Container>
    </section>
  );
}