import { DEFAULT_BRANDING } from "@/config/system-config/defaults-identity";
import { DEFAULT_LEADERSHIP } from "@/config/system-config/defaults-leadership";
import { DEFAULT_CONTACTS, DEFAULT_SOCIALS } from "@/config/system-config/defaults-identity";
import { activeSocialLinks, normalizeSocialLinks, type SocialLinkConfig } from "@/config/system-config/social-links";
import { serviceBaseUrl } from "@/services/api/contexts";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export async function fetchSocialLinksForStructuredData(): Promise<SocialLinkConfig[]> {
  const base = serviceBaseUrl("/api/config") || process.env.API_BACKEND_URL || "https://api-sat-rust.onrender.com";
  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/api/config`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error(`Could not load public social links for structured data: HTTP ${response.status}`);
      return DEFAULT_SOCIALS.links;
    }

    const payload = record(await response.json());
    const config = record(payload?.config);
    const socials = record(config?.socials) as Partial<typeof DEFAULT_SOCIALS> | null;
    if (!socials) return DEFAULT_SOCIALS.links;
    return normalizeSocialLinks(socials.links, { ...DEFAULT_SOCIALS, ...socials });
  } catch (error) {
    console.error("Could not load public social links for structured data:", error);
    return DEFAULT_SOCIALS.links;
  }
}

export function structuredDataForSite(links: readonly SocialLinkConfig[] = DEFAULT_SOCIALS.links) {
  const organizationId = "https://www.senauratech.com/#organization";
  const personId = "https://www.senauratech.com/#person-papa-malick-teuw";
  const websiteId = "https://www.senauratech.com/#website";

  const organization = {
    "@type": "Organization",
    "@id": organizationId,
    name: DEFAULT_BRANDING.name,
    url: "https://www.senauratech.com/",
    logo: "https://www.senauratech.com/brand/logo-mark.png",
    email: DEFAULT_CONTACTS.email,
    telephone: DEFAULT_CONTACTS.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: DEFAULT_CONTACTS.city,
      addressCountry: "SN",
    },
    sameAs: activeSocialLinks(links)
      .filter((link) => link.kind === "profile")
      .map((link) => link.url),
  };

  const person = DEFAULT_LEADERSHIP.items.find((member) => member.id === "cf-1");
  const personGraph = person
    ? {
        "@type": "Person",
        "@id": personId,
        name: person.name,
        jobTitle: person.role,
        description: person.bio,
        knowsAbout: person.expertises,
        worksFor: { "@id": organizationId },
      }
    : null;

  const graph: Record<string, unknown>[] = [
    organization,
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: "https://www.senauratech.com/",
      name: DEFAULT_BRANDING.name,
      inLanguage: "fr-SN",
      publisher: { "@id": organizationId },
    },
  ];
  if (personGraph) graph.push(personGraph);

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
