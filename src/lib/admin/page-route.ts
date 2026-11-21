import { ApiError } from "@/lib/auth/api";

/**
 * Rute yang dipakai sistem, API, atau halaman statis. Halaman kustom tidak
 * boleh memakai rute ini karena akan bertabrakan dengan routing Next.js.
 */
export const reservedPageRoutes = [
  "/",
  "/admin",
  "/api",
  "/artikel",
  "/kegiatan",
  "/program-kerja",
  "/pengurus",
  "/galeri",
  "/tentang",
  "/kontak",
  "/bergabung",
  "/404",
  "/_next",
  "/sitemap.xml",
  "/robots.txt",
] as const;

export function normalizePageRoute(route: string): string {
  const trimmed = route.trim();
  if (!trimmed) return "/";
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : "/";
}

export function isReservedPageRoute(route: string): boolean {
  const normalized = normalizePageRoute(route);
  return reservedPageRoutes.some(
    (reserved) =>
      normalized === reserved ||
      (reserved !== "/" && normalized.startsWith(`${reserved}/`)),
  );
}

export function assertCustomPageRoute(route: string): string {
  const normalized = normalizePageRoute(route);

  if (isReservedPageRoute(normalized)) {
    throw new ApiError(422, "Rute halaman bertabrakan dengan rute sistem.", {
      fieldErrors: {
        route: ["Pilih rute lain yang tidak dipakai halaman sistem, admin, atau API."],
      },
    });
  }

  if (!/^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(normalized)) {
    throw new ApiError(422, "Rute halaman tidak valid.", {
      fieldErrors: {
        route: ["Gunakan huruf kecil, angka, dan tanda hubung, mis. /profil/visi-misi."],
      },
    });
  }

  return normalized;
}
