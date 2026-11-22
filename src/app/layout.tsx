import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { siteNavigation, siteSeo, siteSettings, siteTheme } from "@/lib/cms/public";
import { themeStyleVariables } from "@/lib/theme-css";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const sans = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-sans",
  fallback: ["system-ui", "sans-serif"],
});

const display = localFont({
  src: "./fonts/sora-latin.woff2",
  weight: "100 800",
  style: "normal",
  display: "swap",
  variable: "--font-display",
  fallback: ["system-ui", "sans-serif"],
});

/** Halaman publik memakai ISR; perubahan dari admin memicu revalidatePath. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([siteSettings(), siteSeo()]);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: seo.title,
      template: seo.titleTemplate,
    },
    description: seo.description,
    keywords: seo.keywords,
    authors: [{ name: settings.organizationName }],
    creator: settings.organizationName,
    publisher: settings.organizationName,
    openGraph: {
      type: "website",
      locale: seo.locale,
      url: "/",
      siteName: settings.organizationName,
      title: seo.title,
      description: seo.description,
      images: [seo.ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [seo.ogImage.url],
    },
    icons: {
      icon: [
        { url: "/favicon.ico?v=2", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
        { url: "/favicon-16x16.png?v=2", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
        { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
      ],
      shortcut: "/favicon.ico?v=2",
      apple: [
        { url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
      ],
    },
    robots: seo.robots,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const seo = await siteSeo();

  return {
    width: "device-width",
    initialScale: 1,
    themeColor: seo.themeColor,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settings, navigation, theme] = await Promise.all([
    siteSettings(),
    siteNavigation(),
    siteTheme(),
  ]);

  const seo = await siteSeo();

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.fullName,
    alternateName: settings.organizationName,
    url: siteUrl,
    logo: settings.logo.startsWith("http") ? settings.logo : `${siteUrl}${settings.logo}`,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      ...seo.address,
    },
    sameAs: [settings.instagram],
  };

  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${sans.variable} ${display.variable}`}
      style={themeStyleVariables(theme)}
    >
      <body>
        <SiteChrome
          navbar={
            <Navbar settings={settings} links={navigation.links} cta={navigation.cta} />
          }
          footer={<Footer />}
          globalBanner={<BannerSlot placement="global" />}
        >
          <main id="main-content">{children}</main>
        </SiteChrome>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
