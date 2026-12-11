import { DEFAULT_BRANDING } from "@/config/system-config/defaults-identity";
import { DEFAULT_LEADERSHIP } from "@/config/system-config/defaults-leadership";
import { DEFAULT_CONTACTS, DEFAULT_SOCIALS } from "@/config/system-config/defaults-identity";

export function structuredDataForSite() {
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
    sameAs: [
      DEFAULT_SOCIALS.linkedin,
      DEFAULT_SOCIALS.x,
      DEFAULT_SOCIALS.instagram,
      DEFAULT_SOCIALS.youtube,
      DEFAULT_SOCIALS.facebook,
      DEFAULT_SOCIALS.tiktok,
    ].filter(Boolean),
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
