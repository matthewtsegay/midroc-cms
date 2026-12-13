import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InnerPageLayout } from "@/components/layout/InnerPageLayout";
import { Container } from "@/components/ui/Container";
import { CmsPageBody } from "@/components/pages/CmsPageBody";
import { isMissingResourceError } from "@/lib/api/missing-resource";
import { getContentPage } from "@/lib/api/pages";
import type { ContentPageDetail } from "@/lib/api/types";

type Section = { heading: string; body: string; image?: string; imageAlt?: string; layout?: "TEXT_ONLY" | "IMAGE_LEFT" | "IMAGE_RIGHT" };
type Preset = { title: string; parentCategory: string; subtitle: string; intro: string; sections: Section[] };

const PRESETS: Record<string, Preset> = {
  "about-us": {
    title: "About Us",
    parentCategory: "About Us",
    subtitle: "A construction leader building Ethiopia's future with quality, integrity, and engineering excellence.",
    intro: "Midroc Investment Group is a leading African investment group with a diversified portfolio. Within this group, Midroc Construction Ethiopia PLC stands as one of Ethiopia's most established and trusted construction companies, delivering landmark buildings, roads, bridges, and civil infrastructure that support national growth.",
    sections: [
      { heading: "About the Organization", body: "Midroc Construction Ethiopia PLC operates under Midroc Investment Group, bringing together experienced engineers, modern equipment, and disciplined project management. With 28+ years of construction experience, the company has delivered complex projects for public and private clients while maintaining high standards of quality, safety, and accountability.", image: "/images/about/midroc-office.jpg", imageAlt: "Midroc Corporate Office / Nani Building", layout: "IMAGE_RIGHT" },
      { heading: "Our History", body: "Founded on October 22, 1993, Midroc Construction Ethiopia PLC began its journey with a clear commitment to build reliable infrastructure for a growing nation. From its early years, the company focused on strong engineering practice, skilled people, and dependable delivery.\n\nOver the decades, Midroc Construction has grown in capacity, capability, and trust. Its capital growth reached 830,790,000+ ETB, reflecting sustained investment, operational strength, and a long-term vision for Ethiopia's construction sector.", image: "/images/about/sheraton.jpg", imageAlt: "Sheraton Addis Hotel", layout: "IMAGE_LEFT" },
      { heading: "Landmark Projects & Capability", body: "Our portfolio includes landmark developments such as Sheraton Addis Hotel, Amudi Plaza, and the Midroc Corporate Office / Nani Building, alongside roads, stadiums, airports, and industrial projects. Each project reflects our commitment to practical engineering, cost-effective delivery, and structures built to serve communities for generations.", image: "/images/about/amudi-plaza.jpg", imageAlt: "Amudi Plaza", layout: "IMAGE_RIGHT" },
    ],
  },
  "who-we-are": { title: "About Us", parentCategory: "About Us", subtitle: "A construction leader building Ethiopia's future with quality, integrity, and engineering excellence.", intro: "Midroc Investment Group is a leading African investment group with a diversified portfolio. Within this group, Midroc Construction Ethiopia PLC stands as one of Ethiopia's most established and trusted construction companies, delivering landmark buildings, roads, bridges, and civil infrastructure that support national growth.", sections: [
      { heading: "About the Organization", body: "Midroc Construction Ethiopia PLC operates under Midroc Investment Group, bringing together experienced engineers, modern equipment, and disciplined project management. With 28+ years of construction experience, the company has delivered complex projects for public and private clients while maintaining high standards of quality, safety, and accountability.", image: "/images/about/midroc-office.jpg", imageAlt: "Midroc Corporate Office / Nani Building", layout: "IMAGE_RIGHT" },
      { heading: "Our History", body: "Founded on October 22, 1993, Midroc Construction Ethiopia PLC began its journey with a clear commitment to build reliable infrastructure for a growing nation. From its early years, the company focused on strong engineering practice, skilled people, and dependable delivery.\n\nOver the decades, Midroc Construction has grown in capacity, capability, and trust. Its capital growth reached 830,790,000+ ETB, reflecting sustained investment, operational strength, and a long-term vision for Ethiopia's construction sector.", image: "/images/about/sheraton.jpg", imageAlt: "Sheraton Addis Hotel", layout: "IMAGE_LEFT" },
      { heading: "Landmark Projects & Capability", body: "Our portfolio includes landmark developments such as Sheraton Addis Hotel, Amudi Plaza, and the Midroc Corporate Office / Nani Building, alongside roads, stadiums, airports, and industrial projects. Each project reflects our commitment to practical engineering, cost-effective delivery, and structures built to serve communities for generations.", image: "/images/about/amudi-plaza.jpg", imageAlt: "Amudi Plaza", layout: "IMAGE_RIGHT" },
    ] },
  "core-values": {
    title: "Our Core Values",
    parentCategory: "About Us",
    subtitle: "The principles that guide how we build, collaborate, and deliver lasting value.",
    intro: "At Midroc Construction Ethiopia PLC, our core values shape every decision on site and in the office. They define how we work with clients, communities, and each other—ensuring every project is delivered with professionalism and purpose.",
    sections: [
      { heading: "01. Quality", body: "We deliver construction work that meets rigorous engineering standards, from foundation to finish. Quality is built into our materials, workmanship, supervision, and final handover.", image: "/images/core-values/quality.jpg", imageAlt: "Quality construction work on site", layout: "IMAGE_RIGHT" },
      { heading: "02. Cost-Effectiveness", body: "We plan carefully, manage resources responsibly, and apply practical engineering solutions to deliver strong value without compromising safety or durability.", image: "/images/core-values/cost.jpg", imageAlt: "Construction planning and value engineering", layout: "IMAGE_LEFT" },
      { heading: "03. Efficiency", body: "We use disciplined project management, skilled teams, and the right equipment to deliver projects on time and with dependable performance.", image: "/images/core-values/efficiency.jpg", imageAlt: "Efficient civil engineering operations", layout: "IMAGE_RIGHT" },
      { heading: "04. Integrity", body: "We act honestly and professionally in every engagement. Our clients and partners trust us because we keep our commitments and stand behind our work.", image: "/images/core-values/integrity.jpg", imageAlt: "Professional construction partnership", layout: "IMAGE_LEFT" },
      { heading: "05. Transparency and Accountability", body: "We communicate clearly, document progress, and take responsibility for outcomes. Accountability strengthens trust across every project we deliver.", image: "/images/core-values/transparency.jpg", imageAlt: "Transparent construction project management", layout: "IMAGE_RIGHT" },
      { heading: "06. Teamwork", body: "Engineers, technicians, operators, and partners work as one team. Collaboration helps us solve complex site challenges and deliver better results.", image: "/images/core-values/teamwork.jpg", imageAlt: "Construction teamwork on site", layout: "IMAGE_LEFT" },
      { heading: "07. Environmental Care and Safety", body: "We protect people and the environment through safe work practices, responsible site management, and compliance with safety standards on every project.", image: "/images/core-values/safety.jpg", imageAlt: "Construction safety and environmental care", layout: "IMAGE_RIGHT" },
      { heading: "08. Social Service", body: "We build infrastructure that serves communities—roads, public buildings, and facilities that improve daily life and support Ethiopia's long-term development.", image: "/images/core-values/social.jpg", imageAlt: "Infrastructure serving communities", layout: "IMAGE_LEFT" },
    ],
  },
  "vision-mission": {
    title: "Vision & Mission",
    parentCategory: "About Us",
    subtitle: "Our purpose and direction for building infrastructure that serves Ethiopia for generations.",
    intro: "Midroc Construction Ethiopia PLC is guided by a clear mission and vision. Together, they shape our commitment to quality delivery, responsible growth, and national development through civil engineering excellence.",
    sections: [
      { heading: "Our Mission", body: "To provide high-quality construction services in roads, bridges, dams, large buildings, and stadiums, while producing and supplying concrete and asphalt products that meet the highest standards of safety, durability, and client satisfaction.", image: "/images/projects/road-1.jpg", imageAlt: "Road and civil construction project", layout: "IMAGE_RIGHT" },
      { heading: "Our Vision", body: "To be Ethiopia's most trusted and leading construction company, recognized for engineering excellence, reliable delivery, and meaningful contribution to national infrastructure and economic development.", image: "/images/projects/building-4.jpg", imageAlt: "Landmark building project in Ethiopia", layout: "IMAGE_LEFT" },
      { heading: "How We Deliver", body: "We turn our mission into action through disciplined planning, skilled professionals, modern equipment, and strict quality control. From roads and bridges to landmark buildings and industrial facilities, we deliver projects that create lasting value for communities, clients, and the country.", image: "/images/projects/infra-1.jpg", imageAlt: "Infrastructure project delivery", layout: "IMAGE_RIGHT" },
    ],
  },
};

function normalizeSlug(slug: string) { return slug.trim().toLowerCase(); }

function getPreset(slug: string): Preset | null {
  const key = normalizeSlug(slug);
  if (key === "our-major-goals") return { ...PRESETS["vision-mission"], title: "Vision & Mission" };
  return PRESETS[key] ?? null;
}

async function loadPublishedPage(slug: string): Promise<ContentPageDetail> {
  try { return await getContentPage(slug); } catch (error) { if (isMissingResourceError(error)) notFound(); throw error; }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const preset = getPreset(slug);
  if (preset) return { title: preset.title, description: preset.subtitle };
  const page = await loadPublishedPage(slug);
  const description = page.seo_description?.trim() || page.introduction?.trim() || undefined;
  return { title: page.seo_title?.trim() || page.title.trim(), ...(description ? { description } : {}) };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const preset = getPreset(slug);

  if (preset) {
    return (
      <InnerPageLayout title={preset.title} parentCategory={preset.parentCategory} subtitle={preset.subtitle} padded={false}>
        <div className="bg-[#F8F9F7] py-10 sm:py-14">
          <Container>
            <div className="mx-auto max-w-4xl rounded-[28px] border border-neutral-200/70 bg-white p-8 shadow-[0_2px_14px_rgba(12,21,17,0.02)] sm:p-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">{preset.parentCategory}</p>
              <p className="mt-5 text-lg leading-8 text-[#4B5550]">{preset.intro}</p>
            </div>

            {normalizeSlug(slug) === "vision-mission" || normalizeSlug(slug) === "our-major-goals" ? (
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {["Roads, Bridges & Dams", "Large Buildings & Stadiums", "Concrete & Asphalt Production Supplies"].map((item, i) => (
                  <div key={item} className="rounded-[28px] border border-neutral-200/70 bg-white p-7 shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
                    <p className="text-sm font-bold text-[#D9A826]">0{i + 1}</p>
                    <h3 className="mt-3 text-lg font-extrabold tracking-tight text-[#0C1511]">{item}</h3>
                    <p className="mt-3 text-sm leading-7 text-[#4B5550]">Delivered with engineering discipline, quality materials, and a commitment to safe, durable results.</p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="mt-8 space-y-6">
              {preset.sections.map((section) => {
                const imageLeft = section.layout === "IMAGE_LEFT";
                const hasImage = !!section.image;
                return (
                  <section key={section.heading} className="overflow-hidden rounded-[28px] border border-neutral-200/70 bg-white shadow-[0_2px_14px_rgba(12,21,17,0.02)]">
                    <div className={`grid ${hasImage ? "lg:grid-cols-2" : ""}`}>
                      {hasImage && imageLeft ? (
                        <div className="relative min-h-[260px] bg-neutral-100 lg:min-h-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={section.image} alt={section.imageAlt || section.heading} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                        </div>
                      ) : null}
                      <div className="p-8 sm:p-10">
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A826]">{preset.title}</p>
                        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0C1511] sm:text-3xl">{section.heading}</h2>
                        <p className="mt-5 whitespace-pre-line text-[15px] leading-8 text-[#4B5550] sm:text-base">{section.body}</p>
                      </div>
                      {hasImage && !imageLeft ? (
                        <div className="relative min-h-[260px] bg-neutral-100 lg:min-h-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={section.image} alt={section.imageAlt || section.heading} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                        </div>
                      ) : null}
                    </div>
                  </section>
                );
              })}
            </div>
          </Container>
        </div>
      </InnerPageLayout>
    );
  }

  // Fallback: preserve existing Django CMS integration for all other slugs.
  const page = await loadPublishedPage(slug);
  return <CmsPageBody page={page} />;
}
