import { serviceBaseUrl } from "@/services/api/contexts";

export interface PublicProjectMetadata {
  id: string;
  slug: string;
  title: string;
  description: string;
  image?: string;
}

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

export async function getPublicProject(slug: string): Promise<PublicProjectMetadata | null> {
  const base = serviceBaseUrl("/api/config") || process.env.API_BACKEND_URL || "https://api-sat-rust.onrender.com";
  const response = await fetch(`${base.replace(/\/+$/, "")}/api/config`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new Error(`Impossible de charger la configuration publique (${response.status}).`);
  }

  const payload = record(await response.json());
  const config = record(payload?.config);
  const homeShowcase = record(config?.homeShowcase);
  const weeklySolutions = record(homeShowcase?.weeklySolutions);
  const items = Array.isArray(weeklySolutions?.items) ? weeklySolutions.items : [];

  for (const rawItem of items) {
    const item = record(rawItem);
    if (!item || typeof item.id !== "string" || typeof item.title !== "string") continue;
    if (item.active === false || item.isPublished === false) continue;

    const publicSlug =
      typeof item.slug === "string" && item.slug.trim() ? item.slug.trim() : slugify(item.title) || slugify(item.id);
    if (publicSlug !== slug) continue;

    const description =
      (typeof item.summary === "string" && item.summary.trim()) ||
      (typeof item.problemStatement === "string" && item.problemStatement.trim()) ||
      `Découvrez le projet ${item.title}, une réalisation de SEN AURA TECH.`;
    return {
      id: item.id,
      slug: publicSlug,
      title: item.title,
      description,
      image: typeof item.image === "string" && item.image.trim() ? item.image : undefined,
    };
  }
  return null;
}
