export function getClientIp(request: Request | undefined): string {
  if (!request) return "";

  const headers = request.headers;

  return (
    headers.get("x-nf-client-connection-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    ""
  ).slice(0, 64);
}

export function getUserAgent(request: Request | undefined): string {
  return (request?.headers.get("user-agent") ?? "").slice(0, 500);
}

/**
 * Tolak mutasi lintas situs. Cookie sesi sudah SameSite=Lax, pemeriksaan
 * Origin menambah lapisan pertahanan untuk request POST/PATCH/DELETE.
 */
export function isSameOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    // Tanpa Origin, hanya izinkan bila browser menandai same-origin/none.
    return secFetchSite === "same-origin" || secFetchSite === "none";
  }

  try {
    const originHost = new URL(origin).host;
    const requestHost =
      request.headers.get("x-forwarded-host") ?? request.headers.get("host");

    return Boolean(requestHost) && originHost === requestHost;
  } catch {
    return false;
  }
}
