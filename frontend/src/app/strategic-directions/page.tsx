import type { Metadata } from "next";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Vision & Mission",
  description: "Our purpose and direction for building infrastructure that serves Ethiopia for generations.",
};

const sections = [
  { heading: "Our Mission", body: "To provide high-quality construction services in roads, bridges, dams, large buildings, and stadiums, while producing and supplying concrete and asphalt products that meet the highest standards of safety, durability, and client satisfaction.", image: "/images/projects/road-1.jpg", imageAlt: "Road and civil construction project", imageLeft: false },
  { heading: "Our Vision", body: "To be Ethiopia's most trusted and leading construction company, recognized for engineering excellence, reliable delivery, and meaningful contribution to national infrastructure and economic development.", image: "/images/projects/building-4.jpg", imageAlt: "Landmark building project in Ethiopia", imageLeft: true },
  { heading: "How We Deliver", body: "We turn our mission into action through disciplined planning, skilled professionals, modern equipment, and strict quality control. From roads and bridges to landmark buildings and industrial facilities, we deliver projects that create lasting value for communities, clients, and the country.", image: "/images/projects/infra-1.jpg", imageAlt: "Infrastructure project delivery", imageLeft: false },
];

export default function StrategicDirectionsPage() {
  return (
    <InnerPageLayout title="Vision & Mission" parentCategory="About Us" subtitle="Our purpose and direction for building infrastructure that serves Ethiopia for generations." padded={false}>
      <div className="bg-[#F8F9F7] py-10 sm:py-14">
        <Container>
          <div className="mx-auto max-w-4xl rounded-[28px] border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">About Us</p>
            <p className="mt-5 text-lg leading-8 text-[#4B5550]">Midroc Construction Ethiopia PLC is guided by a clear mission and vision. Together, they shape our commitment to quality delivery, responsible growth, and national development through civil engineering excellence.</p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {["Roads, Bridges & Dams", "Large Buildings & Stadiums", "Concrete & Asphalt Production Supplies"].map((item, i) => (
              <div key={item} className="rounded-[28px] border border-neutral-200/70 bg-white p-7 shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
                <p className="text-sm font-bold text-[#D9A826]">0{i + 1}</p>
                <h3 className="mt-3 text-lg font-extrabold tracking-tight text-[#0C1511]">{item}</h3>
                <p className="mt-3 text-sm leading-7 text-[#4B5550]">Delivered with engineering discipline, quality materials, and a commitment to safe, durable results.</p>
              </div>
            ))}
          </div>

          <div className="mt-8 space-y-6">
            {sections.map((section) => (
              <section key={section.heading} className="overflow-hidden rounded-[28px] border border-neutral-200/70 bg-white shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
                <div className="grid lg:grid-cols-2">
                  {section.imageLeft ? (
                    <div className="relative min-h-[260px] bg-neutral-100 lg:min-h-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={section.image} alt={section.imageAlt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    </div>
                  ) : null}
                  <div className="p-8 sm:p-10">
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">Vision & Mission</p>
                    <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl">{section.heading}</h2>
                    <p className="mt-5 whitespace-pre-line text-[15px] leading-8 text-[#4B5550] sm:text-base">{section.body}</p>
                  </div>
                  {!section.imageLeft ? (
                    <div className="relative min-h-[260px] bg-neutral-100 lg:min-h-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={section.image} alt={section.imageAlt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    </div>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        </Container>
      </div>
    </InnerPageLayout>
  );
}
