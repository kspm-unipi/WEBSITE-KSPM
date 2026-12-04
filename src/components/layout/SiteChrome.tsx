"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { IntroAnimation } from "@/components/IntroAnimation";

interface SiteChromeProps {
  navbar: ReactNode;
  footer: ReactNode;
  globalBanner?: ReactNode;
  children: ReactNode;
}

export function SiteChrome({ navbar, footer, globalBanner, children }: SiteChromeProps) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return <>{children}</>;
  }

  return (
    <div data-site-theme="forest">
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-full bg-white px-5 py-3 text-sm font-semibold text-navy-950 shadow-lg transition focus:translate-y-0"
      >
        Lewati ke konten utama
      </a>
      <IntroAnimation />
      {navbar}
      {globalBanner}
      {children}
      {footer}
    </div>
  );
}
