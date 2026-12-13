import type { ProjectDetail, ProjectList } from "@/lib/api/types";

export type ProjectSegment = "flagship" | "ongoing";
export type ProjectKind = "road" | "building" | "infrastructure";

export type CuratedProject = ProjectDetail & {
  segment: ProjectSegment;
  kind: ProjectKind;
  amharicTitle?: string;
  image: string;
  readMore: string;
};

const img = {
  road1: "/images/careers/hero-4.jpg",
  road2: "/images/careers/culture-a.jpg",
  road3: "/images/projects/road-network.jpg",
  stadium1: "/images/about/sheraton.jpg",
  building1: "/images/careers/hero-1.jpg",
  building2: "/images/careers/hero-2.jpg",
  building3: "/images/careers/hero-3.jpg",
  office: "/images/about/midroc-office.jpg",
  industry: "/images/careers/culture-b.jpg",
  air: "/images/careers/roster.jpg",
};

function p(v: Omit<CuratedProject, "cover_image" | "images" | "category" | "published_at" | "is_featured" | "progress_percent" | "start_date" | "end_date" | "client" | "summary"> & {
  category: string;
  summary?: string;
  client?: string;
  start_date?: string | null;
  end_date?: string | null;
  progress_percent?: string | null;
  featured?: boolean;
  published_at?: string | null;
  gallery?: string[];
}): CuratedProject {
  const cover = { image: v.image, alt_text: v.title, caption: v.amharicTitle || v.title, is_cover: true, display_order: 1 };
  const gallery = (v.gallery && v.gallery.length ? v.gallery : [v.image]).map((image, i) => ({
    image,
    alt_text: v.title,
    caption: v.amharicTitle || v.title,
    is_cover: i === 0,
    display_order: i + 1,
  }));
  return {
    title: v.title,
    slug: v.slug,
    summary: v.summary || v.readMore.slice(0, 160),
    category: { name: v.category, slug: v.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
    status: v.status,
    location: v.location,
    client: v.client || "Public / Private Sector Client",
    start_date: v.start_date ?? null,
    end_date: v.end_date ?? null,
    progress_percent: v.progress_percent ?? null,
    is_featured: v.featured ?? v.segment === "flagship",
    published_at: v.published_at ?? "2026-01-01T00:00:00Z",
    cover_image: cover,
    description: v.description,
    images: gallery,
    segment: v.segment,
    kind: v.kind,
    amharicTitle: v.amharicTitle,
    image: v.image,
    readMore: v.readMore,
  };
}

export const CURATED_PROJECTS: CuratedProject[] = [
  p({ segment:"flagship", kind:"building", title:"Sheraton Addis Hotel Project", slug:"sheraton-addis-hotel-project", category:"Building", status:"COMPLETED", location:"Addis Ababa, Ethiopia", image:img.stadium1, readMore:"A landmark hospitality project delivered with premium structural, finishing, and MEP coordination to international standards.", description:"The Sheraton Addis Hotel project stands as one of Midroc Construction Ethiopia's landmark building deliveries. The scope covered major structural works, high-quality architectural finishing, and disciplined coordination of building systems to meet international hospitality standards. The project reflects Midroc's capacity to execute complex, high-profile developments in the heart of Addis Ababa with quality, safety, and schedule control." }),
  p({ segment:"flagship", kind:"building", title:"African Union Conference Center and Office Complex Project (AU)", amharicTitle:"African Union Conference Center", slug:"african-union-conference-center-and-office-complex-project", category:"Building", status:"COMPLETED", location:"Addis Ababa, Ethiopia", image:img.building3, readMore:"A prestigious institutional complex delivered with high-precision civil, structural, and finishing works for continental operations.", description:"Midroc Construction Ethiopia contributed to the delivery of the African Union Conference Center and Office Complex, a prestigious institutional facility supporting continental operations. The work demanded high-precision civil and structural execution, durable finishes, and careful coordination across multiple building functions. The project demonstrates capability in large, mission-critical public buildings." }),
  p({ segment:"flagship", kind:"building", title:"UNECA Conference Hall and Office Complex Building Project", slug:"uneca-conference-hall-and-office-complex-building-project", category:"Building", status:"COMPLETED", location:"Addis Ababa, Ethiopia", image:img.office, readMore:"A major conference and office complex built to serve international institutional standards with durable, high-quality construction.", description:"The UNECA Conference Hall and Office Complex Building Project involved the construction of modern conference and office facilities designed for international use. Midroc delivered structural and architectural works with attention to quality, durability, and functional performance, supporting a high-profile institutional environment." }),
  p({ segment:"flagship", kind:"building", title:"AfDB (African Development Bank) Project", slug:"afdb-african-development-bank-project", category:"Building", status:"COMPLETED", location:"Addis Ababa, Ethiopia", image:img.building2, readMore:"A high-specification office facility delivered with disciplined construction management and premium building systems integration.", description:"The AfDB project required high-specification office construction, reliable building systems integration, and strict quality control. Midroc Construction Ethiopia executed the works with disciplined project management, delivering a professional facility aligned with international banking and office standards." }),
  p({ segment:"flagship", kind:"building", title:"EEPCo (Ethiopian Electric Power Corporation) Project (Elala Geda)", slug:"eepco-elala-geda-project", category:"Building", status:"COMPLETED", location:"Elala Geda, Ethiopia", image:img.industry, readMore:"Specialized power-sector civil and building works executed to support reliable national energy infrastructure.", description:"The EEPCo Elala Geda project delivered specialized civil and building works supporting Ethiopia's power infrastructure. The project required robust engineering, safe execution, and dependable construction quality to serve long-term operational needs in the energy sector." }),
  p({ segment:"flagship", kind:"building", title:"Midroc Gold Mine Project", slug:"midroc-gold-mine-project", category:"Building", status:"COMPLETED", location:"Ethiopia", image:img.road2, readMore:"Industrial and mining-support construction delivered under demanding site conditions with strong safety and quality controls.", description:"The Midroc Gold Mine Project included industrial and support-facility construction delivered under demanding operational and site conditions. Midroc applied rigorous safety practices, durable structural solutions, and efficient coordination to support mining operations." }),
  p({ segment:"flagship", kind:"building", title:"Meles Zenawi Leadership Academy Project", slug:"meles-zenawi-leadership-academy-project", category:"Building", status:"COMPLETED", location:"Ethiopia", image:img.building1, readMore:"A large institutional campus project combining academic, administrative, and support facilities with durable construction quality.", description:"The Meles Zenawi Leadership Academy Project delivered a large institutional campus with academic, administrative, and support spaces. The works emphasized durable construction, functional planning, and quality finishes to serve long-term institutional use." }),
  p({ segment:"flagship", kind:"building", title:"Michew military camp project", slug:"michew-military-camp-project", category:"Building", status:"COMPLETED", location:"Michew, Ethiopia", image:img.building3, readMore:"Purpose-built camp facilities delivered with practical, durable structures and efficient site execution.", description:"The Michew military camp project provided purpose-built facilities designed for durability, functionality, and efficient use. Midroc delivered the civil and building works with disciplined site management and reliable construction quality." }),
  p({ segment:"flagship", kind:"building", title:"Wolkait Sugar Factory project", slug:"wolkait-sugar-factory-project", category:"Building", status:"COMPLETED", location:"Wolkait, Ethiopia", image:img.industry, readMore:"Heavy industrial construction supporting agro-processing operations, built for performance and long service life.", description:"The Wolkait Sugar Factory project involved heavy industrial civil and structural works supporting large-scale agro-processing operations. Midroc executed robust foundations and industrial structures designed for performance, safety, and long service life." }),
  p({ segment:"flagship", kind:"infrastructure", title:"Arba Minch Airport Project", slug:"arba-minch-airport-project", category:"Infrastructure", status:"COMPLETED", location:"Arba Minch, Ethiopia", image:img.air, readMore:"Airside and landside civil works delivered to support safe, reliable regional air transport operations.", description:"The Arba Minch Airport Project delivered critical airside and landside civil works to improve regional connectivity. The project required precise grading, pavement works, and quality-controlled construction to support safe and reliable airport operations." }),
  p({ segment:"flagship", kind:"road", title:"Jinka Mender Project", amharicTitle:"መሐመዲያ መንደር", slug:"jinka-mender-project", category:"Road", status:"COMPLETED", location:"Jinka, Ethiopia", image:img.road1, readMore:"Road and civil infrastructure works improving access and mobility for communities and local economic activity.", description:"Jinka Mender (መሐመዲያ መንደር) represents Midroc's commitment to building transport links that connect communities. The project delivered road and supporting civil works designed for local conditions, improving mobility, access to services, and economic activity." }),
  p({ segment:"flagship", kind:"building", title:"Bahir Dar Stadium Project", amharicTitle:"ባህር ዳር ስቴዲየም", slug:"bahir-dar-stadium-project", category:"Building", status:"COMPLETED", location:"Bahir Dar, Ethiopia", image:img.stadium1, readMore:"A major sports venue built with large-span structural works and durable public-use facilities.", description:"The Bahir Dar Stadium Project (ባህር ዳር ስቴዲየም) is a major public sports venue delivered with large-span structural systems and durable spectator facilities. Midroc's work supports national sports, community events, and urban development in Bahir Dar." }),
  p({ segment:"flagship", kind:"building", title:"Hawasa Stadium Project", slug:"hawasa-stadium-project", category:"Building", status:"COMPLETED", location:"Hawassa, Ethiopia", image:img.building2, readMore:"A modern stadium project showcasing Midroc’s capability in complex structural and public-assembly construction.", description:"The Hawasa Stadium Project delivered a modern sports and public-assembly venue. The work included complex structural construction, seating and access infrastructure, and durable finishes suited for high-capacity public use." }),
  p({ segment:"flagship", kind:"road", title:"Bele - Bure/Gumer Rural Road Project", amharicTitle:"ቡሬ ጉመር", slug:"bele-bure-gumer-rural-road-project", category:"Road", status:"COMPLETED", location:"SNNPR, Ethiopia", image:img.road2, readMore:"Rural road construction improving year-round access, safety, and connectivity for surrounding communities.", description:"The Bele - Bure/Gumer Rural Road Project (ቡሬ ጉመር) improved year-round access for rural communities. Midroc delivered earthworks, drainage, and road formation suited to local terrain, strengthening connectivity, safety, and local economic movement." }),
  p({ segment:"flagship", kind:"road", title:"Arbaminch - Jinka Road Project", slug:"arbaminch-jinka-road-project", category:"Road", status:"COMPLETED", location:"Arba Minch to Jinka, Ethiopia", image:img.road1, readMore:"A strategic road corridor enhancing regional mobility through challenging terrain with quality civil engineering delivery.", description:"The Arbaminch - Jinka Road Project delivered a strategic transport corridor through challenging terrain. The project strengthened regional mobility and trade by providing reliable road infrastructure built with quality earthworks, drainage, and pavement construction." }),
  p({ segment:"flagship", kind:"building", title:"Gambela Military Camp Project", slug:"gambela-military-camp-project", category:"Building", status:"COMPLETED", location:"Gambela, Ethiopia", image:img.building3, readMore:"Functional camp infrastructure delivered with durable building systems and efficient project execution.", description:"The Gambela Military Camp Project provided durable, functional facilities to support organized operations. Midroc executed the building and civil works with practical design coordination, efficient delivery, and quality construction." }),
  p({ segment:"flagship", kind:"building", title:"Nekemte Military Camp Project", slug:"nekemte-military-camp-project", category:"Building", status:"COMPLETED", location:"Nekemte, Ethiopia", image:img.building1, readMore:"Camp facilities constructed to provide reliable, long-lasting accommodation and operational support spaces.", description:"The Nekemte Military Camp Project delivered reliable accommodation and operational support buildings. The works focused on durable construction, efficient site delivery, and practical functionality for long-term use." }),

  // Ongoing / active samples
  p({ segment:"ongoing", kind:"building", title:"Asaita Stadium Project", amharicTitle:"አሶሳ ስቴዲየም ፕሮጀክት", slug:"asaita-stadium-project", category:"Building", status:"ONGOING", location:"Asaita, Ethiopia", image:img.stadium1, progress_percent:"68", readMore:"An active stadium development delivering modern sports infrastructure and community gathering space for Asaita.", description:"The Asaita Stadium Project (አሶሳ ስቴዲየም ፕሮጀክት) is an ongoing sports infrastructure development. Midroc is delivering structural, civil, and finishing works to create a durable public venue that supports athletics, events, and local pride." }),
  p({ segment:"ongoing", kind:"road", title:"Azezo Metema Road Project", slug:"azezo-metema-road-project", category:"Road", status:"ONGOING", location:"Azezo - Metema, Ethiopia", image:img.road1, progress_percent:"54", readMore:"A key road corridor under construction to improve trade mobility and safe transport between Azezo and Metema.", description:"The Azezo Metema Road Project is an active transport corridor project improving movement of people and goods. Works include earthworks, drainage structures, and pavement construction engineered for safety, durability, and regional connectivity." }),
  p({ segment:"ongoing", kind:"infrastructure", title:"Addis Zemen Airport", slug:"addis-zemen-airport", category:"Infrastructure", status:"ONGOING", location:"Addis Zemen, Ethiopia", image:img.air, progress_percent:"47", readMore:"Airport civil works underway to expand regional air access with quality-controlled pavement and support infrastructure.", description:"The Addis Zemen Airport project is delivering essential aviation civil infrastructure. Midroc's scope focuses on quality-controlled earthworks, pavement, and support facilities to enable safe and reliable regional air access." }),
  p({ segment:"ongoing", kind:"building", title:"Assayita Mesjid Project", amharicTitle:"አሳይታ ታለቁ መስጊድ", slug:"assayita-mesjid-project", category:"Building", status:"ONGOING", location:"Asaita, Ethiopia", image:img.building1, progress_percent:"61", readMore:"A significant community religious building under construction with careful structural and architectural craftsmanship.", description:"The Assayita Mesjid Project (አሳይታ ታለቁ መስጊድ) is an ongoing community landmark. Midroc is delivering structural and architectural works with attention to durability, craftsmanship, and respectful execution of a significant place of worship." }),
  p({ segment:"ongoing", kind:"building", title:"Ethiopian Construction Works Corporation (ECWC) Project", slug:"ecwc-project", category:"Building", status:"ONGOING", location:"Ethiopia", image:img.office, progress_percent:"39", readMore:"An active construction partnership project delivering dependable civil and building works for institutional needs.", description:"The ECWC Project is an ongoing collaboration delivering civil and building works to support institutional infrastructure requirements. The project applies Midroc's disciplined construction management, quality control, and safety practices." }),
  p({ segment:"ongoing", kind:"infrastructure", title:"Bonga Airstrip Runway (Bonga Airstrip Light Aircraft Landing Site)", amharicTitle:"ቦንጋ ቀላል አውሮፕላን ማረፊያ", slug:"bonga-airstrip-runway-light-aircraft-landing-site", category:"Infrastructure", status:"ONGOING", location:"Bonga, Ethiopia", image:img.air, progress_percent:"72", readMore:"Runway and airstrip civil works improving light-aircraft access and regional service connectivity for Bonga.", description:"The Bonga Airstrip Runway / Light Aircraft Landing Site (ቦንጋ ቀላል አውሮፕላን ማረፊያ) is an active infrastructure project improving regional air access. Midroc is constructing runway and support civil works with careful grading, drainage, and pavement quality for safe light-aircraft operations." }),
];

export function getCuratedProjects(): CuratedProject[] { return CURATED_PROJECTS; }
export function getCuratedProject(slug: string): CuratedProject | undefined { return CURATED_PROJECTS.find((p) => p.slug === slug); }
export function toProjectList(p: CuratedProject): ProjectList {
  const { title, slug, summary, category, status, location, client, start_date, end_date, progress_percent, is_featured, published_at, cover_image } = p;
  return { title, slug, summary, category, status, location, client, start_date, end_date, progress_percent, is_featured, published_at, cover_image };
}
