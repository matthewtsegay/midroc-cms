import type { Metadata } from "next";

import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { resolveChannelTarget } from "@/components/layout/Footer";
import { getAllOfficeLocations } from "@/lib/api/contact";

export const metadata: Metadata = {
  title: "Contact",
};

export default async function ContactPage() {
  const offices = await getAllOfficeLocations();

  return (
    <InnerPageLayout
      title="Contact Us"
      parentCategory="Company"
      subtitle="Reach our offices and public contact channels for inquiries and support."
    >
      <Container>
        <div className="mb-8 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
          <p className="max-w-2xl text-lg leading-8 text-ink-muted">
            Office locations and public contact channels.
          </p>
        </div>

        {offices.length > 0 ? (
          <ul role="list" className="grid gap-6 lg:grid-cols-2">
            {offices.map((office, index) => {
              const cityLine = [office.city.trim(), office.country.trim()]
                .filter(Boolean)
                .join(", ");
              const channels = [...office.channels].sort(
                (first, second) =>
                  first.display_order - second.display_order,
              );

              return (
                <li
                  key={`${office.name}-${index}`}
                  className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10"
                >
                  <section aria-labelledby={`office-heading-${index}`}>
                    <h2
                      id={`office-heading-${index}`}
                      className="text-xl font-semibold tracking-tight text-brand-dark sm:text-2xl"
                    >
                      {office.name}
                    </h2>
                    <address className="mt-4 not-italic text-sm leading-7 text-ink-muted">
                      {office.address.trim() ? (
                        <p className="whitespace-pre-line">
                          {office.address}
                        </p>
                      ) : null}
                      {cityLine ? <p>{cityLine}</p> : null}
                    </address>

                    {channels.length > 0 ? (
                      <div className="mt-6 border-t border-line pt-5">
                        <h3 className="text-sm font-semibold text-brand-dark">
                          Contact channels
                        </h3>
                        <ul role="list" className="mt-3 space-y-3">
                          {channels.map((channel, channelIndex) => {
                            const target = resolveChannelTarget(channel);
                            const label = channel.label.trim();

                            return (
                              <li
                                key={`${channel.channel_type}-${channel.display_order}-${channelIndex}`}
                                className="break-words text-sm"
                              >
                                {label ? (
                                  <span className="block text-xs font-medium uppercase tracking-wide text-ink-muted">
                                    {label}
                                  </span>
                                ) : null}
                                {target ? (
                                  <a
                                    href={target.href}
                                    className="mt-1 inline-block font-medium text-brand-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                                  >
                                    {channel.value}
                                  </a>
                                ) : (
                                  <span className="mt-1 block text-ink">
                                    {channel.value}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}
                  </section>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-neutral-200/80 bg-white p-6 text-ink-muted shadow-xs sm:rounded-3xl sm:p-10">
            No office locations are available.
          </p>
        )}
      </Container>
    </InnerPageLayout>
  );
}
