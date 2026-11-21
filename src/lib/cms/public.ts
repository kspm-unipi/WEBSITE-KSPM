import "server-only";
import { cache } from "react";
import { getSiteSettings, getSeo, getNavigation } from "./settings";
import { getActiveTheme } from "./themes";

/**
 * Versi cache-per-request agar layout dan komponen anak tidak
 * melakukan query database berulang pada satu permintaan.
 */
export const siteSettings = cache(getSiteSettings);
export const siteSeo = cache(getSeo);
export const siteNavigation = cache(getNavigation);
export const siteTheme = cache(getActiveTheme);
