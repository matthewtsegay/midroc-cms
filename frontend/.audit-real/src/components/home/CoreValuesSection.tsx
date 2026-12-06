import type { CoreValue } from "@/lib/api/types";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { ValueCard } from "@/components/shared/ValueCard";
import { Container } from "@/components/ui/Container";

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
      className="border-y border-line bg-surface-raised py-16 sm:py-20 lg:py-24"
    >
      <Container>
        <SectionHeading
          id="core-values-heading"
          title="Core Values"
        />

        <ul
          role="list"
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {orderedValues.map((value, index) => (
            <li key={`${value.slug}-${index}`} className="h-full">
              <ValueCard value={value} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
