import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getActiveBanners, type ActiveBanner } from "@/lib/cms";
import type { BannerPlacement } from "@/lib/validation/content";

interface BannerSlotProps {
  placement: BannerPlacement;
  pageSlug?: string;
}

function safeHref(link?: string): string | undefined {
  const value = link?.trim();
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//")) return value;

  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return undefined;
  }

  return undefined;
}

function BannerContent({ banner, href }: { banner: ActiveBanner; href?: string }) {
  return (
    <>
      <div className="relative h-36 sm:h-44 lg:h-48">
        {banner.mobileImage ? (
          <Image
            src={banner.mobileImage}
            alt=""
            fill
            sizes="100vw"
            className="object-cover sm:hidden"
          />
        ) : null}
        <Image
          src={banner.image}
          alt={banner.title}
          fill
          sizes="100vw"
          className={`object-cover ${banner.mobileImage ? "hidden sm:block" : ""}`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-navy-950/5" />
        <div className="absolute inset-y-0 left-0 flex max-w-xl flex-col justify-center gap-2 p-5 sm:p-7">
          <p className="font-display text-base font-semibold leading-snug text-white sm:text-xl">
            {banner.title}
          </p>
          {href ? (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold-400 px-3 py-1.5 text-[10.5px] font-bold text-navy-950">
              Selengkapnya
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </>
  );
}

export async function BannerSlot({ placement, pageSlug }: BannerSlotProps) {
  const banners = (await getActiveBanners(placement, pageSlug ? { pageSlug } : {})).slice(0, 3);
  if (banners.length === 0) return null;

  return (
    <section aria-label="Banner" className="bg-white">
      <div className="container-x space-y-3 py-4">
        {banners.map((banner) => {
          const href = safeHref(banner.link);
          const className =
            "group block overflow-hidden rounded-2xl border border-navy-100 shadow-sm transition hover:shadow-card";

          if (!href) {
            return (
              <div key={banner.id} className={className}>
                <BannerContent banner={banner} />
              </div>
            );
          }

          if (href.startsWith("/")) {
            return (
              <Link key={banner.id} href={href} className={className}>
                <BannerContent banner={banner} href={href} />
              </Link>
            );
          }

          return (
            <a
              key={banner.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={className}
            >
              <BannerContent banner={banner} href={href} />
            </a>
          );
        })}
      </div>
    </section>
  );
}
