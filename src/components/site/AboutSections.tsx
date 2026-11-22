import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Lightbulb,
  Quote,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import type {
  AboutContent,
  AboutDirection,
  AboutSectionKey,
  SiteSettings,
} from "@content/types";
import {
  aboutSectionOrder,
  missionItemImage,
  missionItemImageAlt,
  missionItemText,
} from "@/lib/about-content";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { CtaBlock } from "@/components/site/HomeBlocks";
import { HighlightedText } from "@/components/ui/HighlightedText";

const valueIcons = {
  integrity: ShieldCheck,
  innovation: Lightbulb,
  collaboration: Users,
  professionalism: BriefcaseBusiness,
} as const;

const defaultDirection: AboutDirection = {
  eyebrow: "Arah & Tujuan",
  title: "Bergerak dengan arah yang jelas.",
  description:
    "Arah organisasi kami dirancang agar setiap kegiatan bukan sekadar agenda, tetapi bagian dari perjalanan membangun literasi pasar modal yang berkelanjutan di lingkungan kampus.",
  goalTitle: "Tujuan organisasi",
  goalDescription:
    "Tujuan ini menjadi acuan dalam menyusun program, mengukur capaian, dan menjaga relevansi KSPM UNIPI bagi anggota.",
  goals: [],
  stepsTitle: "Langkah mencapai tujuan",
  steps: [],
};

type AboutSettings = Pick<
  SiteSettings,
  "organizationName" | "fullName" | "cta" | "labels" | "whatsapp"
>;

interface AboutSectionsProps {
  content: AboutContent;
  settings: AboutSettings;
}

export function AboutSections({ content, settings }: AboutSectionsProps) {
  const order = aboutSectionOrder(content);

  const sections: Record<AboutSectionKey, ReactNode> = {
    story: <StorySection key="story" content={content} settings={settings} />,
    visionMission: (
      <VisionMissionSection key="visionMission" content={content} settings={settings} />
    ),
    direction: <DirectionSection key="direction" content={content} />,
    values: <ValuesSection key="values" content={content} />,
    timeline: <TimelineSection key="timeline" content={content} />,
    cta: <CtaSection key="cta" content={content} settings={settings} />,
  };

  return <>{order.map((key) => sections[key])}</>;
}

/* ------------------------------------------------------------------ */
/* Cerita Kami                                                         */
/* ------------------------------------------------------------------ */

function StorySection({
  content,
  settings,
}: {
  content: AboutContent;
  settings: AboutSettings;
}) {
  const primary = content.storyCtaPrimary ?? {
    label: "Kenali pengurus kami",
    href: "/pengurus",
  };
  const secondary = content.storyCtaSecondary ?? {
    label: "Cara bergabung",
    href: "/bergabung",
  };

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="container-x grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <div className="relative">
            <div className="relative aspect-[4/4.4] overflow-hidden rounded-[2rem] border border-navy-100 shadow-soft">
              {content.image ? (
                <Image
                  src={content.image}
                  alt={content.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-950 to-royal-900" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/55 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                  {settings.organizationName}
                </p>
                <p className="mt-1 text-sm font-medium text-white/85">
                  {content.imageCaption}
                </p>
              </div>
            </div>
            <div className="absolute -right-3 bottom-16 w-40 rounded-2xl bg-gold-400 p-4 text-navy-950 shadow-2xl sm:-right-5">
              <p className="font-display text-2xl font-bold">
                {content.badgeTitle || "Sejak 2025"}
              </p>
              <p className="mt-1 text-[11px] font-medium leading-snug opacity-80">
                {content.badgeDescription || "Tumbuh bersama mahasiswa UNIPI"}
              </p>
            </div>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              {content.eyebrow}
            </p>
            <h2 className="mt-4 text-balance font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] text-navy-950 sm:text-4xl">
              <HighlightedText
                text={content.title}
                highlight={content.highlight}
                tone="light"
              />
            </h2>
          </Reveal>

          <Reveal delay={80}>
            <div className="mt-6 space-y-4 text-[14.5px] leading-[1.85] text-slate-600">
              {content.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={primary.href}
                className="group inline-flex items-center gap-2 rounded-full bg-navy-950 px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-navy-900"
              >
                {primary.label}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href={secondary.href}
                className="inline-flex items-center gap-2 rounded-full border border-navy-200 px-5 py-3 text-[13px] font-semibold text-navy-900 transition hover:border-royal-300 hover:text-royal-700"
              >
                {secondary.label}
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Visi & Misi                                                         */
/* ------------------------------------------------------------------ */

function VisionMissionSection({
  content,
  settings,
}: {
  content: AboutContent;
  settings: AboutSettings;
}) {
  return (
    <section className="bg-mist py-20 sm:py-24">
      <div className="container-x">
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="relative h-full overflow-hidden rounded-[2rem] bg-navy-950 p-8 text-white sm:p-10">
              <div className="absolute inset-0 bg-grid opacity-40" aria-hidden="true" />
              <div
                className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-royal-600/30 blur-[90px]"
                aria-hidden="true"
              />
              <div className="relative">
                <span className="inline-flex rounded-full border border-gold-400/25 bg-gold-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-300">
                  {content.visionLabel || "Visi"}
                </span>
                <h2 className="mt-6 text-balance font-display text-2xl font-semibold leading-snug sm:text-[28px]">
                  {content.visionTitle || "Arah yang ingin kami wujudkan."}
                </h2>
                <p className="mt-5 text-[15px] leading-relaxed text-white/65">
                  {content.vision}
                </p>
                {content.visionImage ? (
                  <div className="relative mt-7 aspect-[16/10] overflow-hidden rounded-2xl border border-white/10">
                    <Image
                      src={content.visionImage}
                      alt={content.visionImageAlt || "Gambar pendukung visi"}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                    {content.visionImageCaption ? (
                      <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950/85 to-transparent px-4 pb-3 pt-8 text-[11px] font-medium text-white/75">
                        {content.visionImageCaption}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-6">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-400 text-navy-950">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                  <p className="text-[12px] leading-snug text-white/50">
                    {settings.fullName}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="h-full rounded-[2rem] border border-navy-100 bg-white p-8 shadow-soft sm:p-10">
              <span className="inline-flex rounded-full bg-royal-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-royal-700">
                {content.missionLabel || "Misi"}
              </span>
              <h2 className="mt-6 font-display text-2xl font-semibold text-navy-950 sm:text-[28px]">
                {content.missionTitle || "Langkah untuk mencapainya."}
              </h2>
              <ul className="mt-6 space-y-4">
                {content.mission.map((item, index) => {
                  const image = missionItemImage(item);
                  return (
                    <li key={`${missionItemText(item).slice(0, 24)}-${index}`} className="flex gap-3">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-100 text-[10px] font-bold text-gold-700">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[13.5px] leading-relaxed text-slate-600">
                          {missionItemText(item)}
                        </span>
                        {image ? (
                          <div className="relative mt-2 h-28 w-full max-w-[220px] overflow-hidden rounded-lg border border-navy-100">
                            <Image
                              src={image}
                              alt={missionItemImageAlt(item) || `Ilustrasi misi ${index + 1}`}
                              fill
                              sizes="220px"
                              className="object-cover"
                            />
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Arah & Tujuan                                                       */
/* ------------------------------------------------------------------ */

function DirectionSection({ content }: { content: AboutContent }) {
  const direction = content.direction ?? defaultDirection;

  return (
    <section className="bg-mist py-20 sm:py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={{
              eyebrow: direction.eyebrow,
              title: direction.title,
              description: direction.description,
            }}
          />
        </Reveal>

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-[2rem] border border-navy-100 bg-white p-8 shadow-soft sm:p-10">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy-950 text-gold-300">
                <Target className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-navy-950">
                {direction.goalTitle}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                {direction.goalDescription}
              </p>
              <ul className="mt-6 space-y-3">
                {direction.goals.map((goal, index) => (
                  <li key={`${goal.slice(0, 24)}-${index}`} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-100 text-[10px] font-bold text-gold-700">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[13.5px] leading-relaxed text-slate-600">
                      {goal}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="h-full rounded-[2rem] bg-navy-950 p-8 text-white sm:p-10">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-300">
                {direction.stepsTitle}
              </p>
              <ol className="mt-6 space-y-4">
                {direction.steps.map((step, index) => (
                  <li
                    key={`${step.title.slice(0, 24)}-${index}`}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-400 text-[10px] font-bold text-navy-950">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h4 className="font-display text-[15px] font-semibold text-white">
                        {step.title}
                      </h4>
                    </div>
                    <p className="mt-2 pl-9 text-[12.5px] leading-relaxed text-white/60">
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Nilai Organisasi                                                    */
/* ------------------------------------------------------------------ */

function ValuesSection({ content }: { content: AboutContent }) {
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={{
              eyebrow: content.valuesEyebrow || "Nilai Kami",
              title: content.valuesTitle || "Empat nilai yang kami pegang.",
              highlight: content.valuesHighlight || "kami pegang",
              description:
                content.valuesDescription ||
                "Nilai-nilai ini menjadi kompas dalam setiap program, keputusan, dan interaksi di KSPM UNIPI.",
            }}
            align="center"
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.values.map((value, index) => {
            const Icon = valueIcons[value.icon];
            return (
              <Reveal key={`${value.title}-${index}`} delay={index * 80}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-navy-100 bg-white p-6 transition duration-500 hover:-translate-y-1 hover:border-royal-200 hover:shadow-card">
                  <span className="absolute right-5 top-4 font-display text-4xl font-bold text-navy-100">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy-950 text-gold-300 transition group-hover:bg-royal-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-semibold text-navy-950">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                    {value.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sejarah, Perjalanan & Kutipan                                       */
/* ------------------------------------------------------------------ */

function TimelineSection({ content }: { content: AboutContent }) {
  return (
    <section className="bg-mist py-20 sm:py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={{
              eyebrow: content.timelineEyebrow || "Perjalanan",
              title: content.timelineTitle,
              description: content.timelineDescription,
            }}
          />
        </Reveal>

        <div className="mt-12 grid gap-y-8 md:grid-cols-2 md:gap-x-12">
          {content.timeline.map((item, index) => (
            <Reveal key={`${item.year}-${item.title}-${index}`} delay={index * 70}>
              <div className="relative flex gap-5 border-l border-navy-200 pl-6 md:border-l-0 md:pl-0">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold-500 ring-4 ring-gold-100 md:hidden" />
                <p className="w-16 shrink-0 font-display text-2xl font-bold text-gold-600">
                  {item.year}
                </p>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-navy-950">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                  {item.image ? (
                    <div className="relative mt-3 h-36 w-full max-w-sm overflow-hidden rounded-xl border border-navy-100">
                      <Image
                        src={item.image}
                        alt={item.imageAlt || `Dokumentasi ${item.title}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 360px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-14">
          <div className="relative overflow-hidden rounded-[2rem] border border-navy-100 bg-white p-8 shadow-soft sm:p-10">
            <Quote className="absolute right-8 top-8 h-14 w-14 text-navy-50" />
            <p className="relative max-w-3xl text-balance font-display text-xl font-medium leading-relaxed text-navy-950 sm:text-2xl">
              &ldquo;{content.quote.text}&rdquo;
            </p>
            <div className="relative mt-6 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-950 text-[11px] font-bold text-gold-300">
                <Check className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-navy-950">{content.quote.name}</p>
                <p className="text-[11px] text-slate-500">{content.quote.role}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ajakan Bergabung                                                    */
/* ------------------------------------------------------------------ */

function CtaSection({
  content,
  settings,
}: {
  content: AboutContent;
  settings: AboutSettings;
}) {
  const cta = content.cta;

  return (
    <CtaBlock
      cta={{
        eyebrow: cta?.eyebrow || settings.cta.eyebrow,
        title: cta?.title || settings.cta.title,
        highlight: cta?.highlight ?? settings.cta.highlight,
        description: cta?.description || settings.cta.description,
        whatsappMessage: settings.cta.whatsappMessage,
      }}
      labels={settings.labels}
      whatsapp={settings.whatsapp}
      action={
        cta
          ? { label: cta.buttonLabel, href: cta.buttonHref }
          : { label: settings.labels.joinCta, href: "/bergabung" }
      }
    />
  );
}
