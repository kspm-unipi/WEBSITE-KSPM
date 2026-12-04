import { ArrowUpRight } from "lucide-react";
import type { Partner, PartnerCategory, SectionIntro } from "@content/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/cn";
import {
  defaultSectionDesign,
  sectionDesignClassName,
  sectionDesignStyle,
  type SectionDesign,
} from "@/lib/section-design";

const intro: SectionIntro = {
  eyebrow: "Kolaborasi & Mitra",
  title: "Bersinergi untuk Literasi Pasar Modal",
  highlight: "Literasi Pasar Modal",
  description:
    "KSPM UNIPI membuka ruang kolaborasi bersama institusi, perusahaan, dan komunitas yang mendukung pengembangan literasi pasar modal.",
};

const categoryOrder: PartnerCategory[] = [
  "kolaborasi",
  "sponsorship",
  "mitra-institusi",
];

const categoryLabels: Record<PartnerCategory, string> = {
  kolaborasi: "Kolaborasi",
  sponsorship: "Sponsorship",
  "mitra-institusi": "Mitra Institusi",
};

function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function PartnerCard({ partner }: { partner: Partner }) {
  const href = safeHref(partner.websiteUrl);
  const body = (
    <>
      <span className="logo-tile flex h-24 w-full items-center justify-center overflow-hidden rounded-xl bg-white p-2 ring-1 ring-navy-50 sm:h-28">
        {partner.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={partner.logo}
            alt={`Logo ${partner.name}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-navy-950 to-royal-800 font-display text-lg font-semibold tracking-wide text-gold-300">
            {initials(partner.name)}
          </span>
        )}
      </span>
      <span className="mt-3 flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-[12.5px] font-semibold leading-snug text-navy-950 transition group-hover:text-royal-700">
            {partner.name}
          </span>
          {partner.description ? (
            <span className="mt-1 line-clamp-2 block text-[10.5px] leading-relaxed text-slate-500">
              {partner.description}
            </span>
          ) : null}
        </span>
        {href ? (
          <ArrowUpRight
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-gold-600"
            aria-hidden="true"
          />
        ) : null}
      </span>
    </>
  );

  const className =
    "group flex h-full flex-col rounded-2xl border border-navy-100 bg-white p-3.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 sm:p-4";

  if (!href) {
    return (
      <div className={className} title={partner.name}>
        {body}
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      title={`Kunjungi website ${partner.name}`}
      aria-label={`Kunjungi website ${partner.name} (buka di tab baru)`}
    >
      {body}
    </a>
  );
}

export function PartnersBlock({
  partners,
  design,
}: {
  partners: Partner[];
  design?: SectionDesign;
}) {
  if (partners.length === 0) return null;

  const d = design ?? defaultSectionDesign;
  const groups = categoryOrder
    .map((category) => ({
      category,
      label: categoryLabels[category],
      items: partners.filter((partner) => partner.category === category),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <section
      id="mitra"
      aria-label="Kolaborasi dan mitra KSPM UNIPI"
      className={cn(
        "relative overflow-hidden bg-[linear-gradient(180deg,#0b1f17_0%,#10271d_50%,#0b1f17_100%)] py-20 sm:py-24",
        sectionDesignClassName(d),
      )}
      style={sectionDesignStyle(d)}
    >
      <div
        className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-gold-400/10 blur-[110px]"
        aria-hidden="true"
      />
      <div
        className="absolute -right-20 bottom-8 h-80 w-80 rounded-full bg-royal-600/5 blur-[110px]"
        aria-hidden="true"
      />

      <div className="container-x relative">
        <Reveal>
          <SectionHeading intro={intro} align="center" />
        </Reveal>

        <div className="mt-12 space-y-10 sm:mt-14 sm:space-y-12">
          {groups.map((group, groupIndex) => (
            <Reveal key={group.category} delay={groupIndex * 80}>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-navy-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-navy-800 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
                  {group.label}
                </span>
                <span
                  className="h-px flex-1 bg-gradient-to-r from-navy-100 to-transparent"
                  aria-hidden="true"
                />
                <span className="text-[10.5px] font-semibold text-slate-400">
                  {group.items.length} mitra
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {group.items.map((partner) => (
                  <PartnerCard key={partner.id} partner={partner} />
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
