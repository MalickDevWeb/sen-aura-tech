import type { MetadataRoute } from "next";
import { serviceBaseUrl } from "@/services/api/contexts";
import { TAB_PATHS } from "@/shared/routes";

const SITE_URL = "https://www.senauratech.com";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const privateTabs = new Set(["dashboard", "paiement_retour", "verification_facture"]);
  const urls: MetadataRoute.Sitemap = Object.entries(TAB_PATHS)
    .filter(([tab]) => !privateTabs.has(tab))
    .map(([, path]) => ({
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      changeFrequency: path === "/" ? "weekly" : "monthly",
      priority: path === "/" ? 1 : path === "/services" ? 0.9 : 0.7,
    }));

  try {
    const base =
      serviceBaseUrl("/api/config") ||
      process.env.API_BACKEND_URL ||
      "https://api-sat-rust.onrender.com";
    const response = await fetch(`${base.replace(/\/+$/, "")}/api/config`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return urls;

    const payload = record(await response.json());
    const config = record(payload?.config);
    const homeShowcase = record(config?.homeShowcase);
    const weeklySolutions = record(homeShowcase?.weeklySolutions);
    const items = Array.isArray(weeklySolutions?.items) ? weeklySolutions.items : [];
    const seen = new Set<string>();

    for (const rawItem of items) {
      const item = record(rawItem);
      if (!item || item.active === false || item.isPublished === false) continue;
      if (typeof item.title !== "string" || typeof item.id !== "string") continue;
      const explicitSlug =
        typeof item.slug === "string" && item.slug.trim()
          ? item.slug.trim()
          : slugify(item.title) || slugify(item.id);
      if (!explicitSlug || seen.has(explicitSlug)) continue;
      seen.add(explicitSlug);
      urls.push({
        url: `${SITE_URL}/projets/${encodeURIComponent(explicitSlug)}`,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    return urls;
  }

  return urls;
}
