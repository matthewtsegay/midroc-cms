import type { CoreValue } from "@/lib/api/types";

import { Card } from "@/components/ui/Card";

export function ValueCard({ value }: { value: CoreValue }) {
  return (
    <Card className="flex h-full flex-col p-6">
      <span
        aria-hidden="true"
        className="mb-5 flex h-10 w-10 items-center justify-center rounded-full border border-brand-gold/40 bg-brand-gold-soft"
      >
        <span className="h-2.5 w-2.5 rotate-45 bg-brand-gold" />
      </span>

      <h3 className="text-lg font-semibold leading-snug tracking-tight text-brand-dark">
        {value.title}
      </h3>

      {value.description.trim() ? (
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          {value.description}
        </p>
      ) : null}
    </Card>
  );
}
