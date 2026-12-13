import type { Metadata } from "next";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Our Core Values",
  description: "The principles that guide how Midroc Construction Ethiopia builds, collaborates, and delivers lasting value.",
};

const values = [
  { n: "01", title: "Quality", body: "We deliver construction work that meets rigorous engineering standards, from foundation to finish. Quality is built into our materials, workmanship, supervision, and final handover.", image: "/images/core-values/quality.jpg", alt: "Quality construction work on site" },
  { n: "02", title: "Cost-Effectiveness", body: "We plan carefully, manage resources responsibly, and apply practical engineering solutions to deliver strong value without compromising safety or durability.", image: "/images/core-values/cost.jpg", alt: "Construction planning and value engineering" },
  { n: "03", title: "Efficiency", body: "We use disciplined project management, skilled teams, and the right equipment to deliver projects on time and with dependable performance.", image: "/images/core-values/efficiency.jpg", alt: "Efficient civil engineering operations" },
  { n: "04", title: "Integrity", body: "We act honestly and professionally in every engagement. Our clients and partners trust us because we keep our commitments and stand behind our work.", image: "/images/core-values/integrity.jpg", alt: "Professional construction partnership" },
  { n: "05", title: "Transparency and Accountability", body: "We communicate clearly, document progress, and take responsibility for outcomes. Accountability strengthens trust across every project we deliver.", image: "/images/core-values/transparency.jpg", alt: "Transparent construction project management" },
  { n: "06", title: "Teamwork", body: "Engineers, technicians, operators, and partners work as one team. Collaboration helps us solve complex site challenges and deliver better results.", image: "/images/core-values/teamwork.jpg", alt: "Construction teamwork on site" },
  { n: "07", title: "Environmental Care and Safety", body: "We protect people and the environment through safe work practices, responsible site management, and compliance with safety standards on every project.", image: "/images/core-values/safety.jpg", alt: "Construction safety and environmental care" },
  { n: "08", title: "Social Service", body: "We build infrastructure that serves communities—roads, public buildings, and facilities that improve daily life and support Ethiopia's long-term development.", image: "/images/core-values/social.jpg", alt: "Infrastructure serving communities" },
];

export default function MajorGoalsPage() {
  return (
    <InnerPageLayout title="Our Core Values" parentCategory="About Us" subtitle="The principles that guide how we build, collaborate, and deliver lasting value." padded={false}>
      <div className="bg-[#F8F9F7] py-10 sm:py-14">
        <Container>
          <div className="mx-auto max-w-4xl rounded-[28px] border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">About Us</p>
            <p className="mt-5 text-lg leading-8 text-[#4B5550]">At Midroc Construction Ethiopia PLC, our core values shape every decision on site and in the office. They define how we work with clients, communities, and each other—ensuring every project is delivered with professionalism and purpose.</p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {values.map((v) => (
              <article key={v.n} className="overflow-hidden rounded-[28px] border border-neutral-200/70 bg-white shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
                <div className="relative aspect-[16/9] bg-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.image} alt={v.alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  <div className="absolute left-5 top-5 inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-white/92 px-3 text-sm font-bold text-[#143D29] shadow-sm ring-1 ring-black/5">
                    {v.n}
                  </div>
                </div>
                <div className="p-7 sm:p-8">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D9A826]">Core Value {v.n}</p>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0C1511]">{v.title}</h2>
                  <p className="mt-4 text-[15px] leading-7 text-[#4B5550]">{v.body}</p>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </div>
    </InnerPageLayout>
  );
}
