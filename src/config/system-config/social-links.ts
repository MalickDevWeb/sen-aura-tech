import type { SocialsConfig, SystemConfig } from "./types";

export type SocialLinkKind = "profile" | "community";

export interface SocialLinkConfig {
  id: string;
  name: string;
  url: string;
  platform: string;
  kind: SocialLinkKind;
  enabled: boolean;
}

export const SOCIAL_PLATFORM_OPTIONS = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "telegram", label: "Telegram" },
  { value: "threads", label: "Threads" },
  { value: "snapchat", label: "Snapchat" },
  { value: "pinterest", label: "Pinterest" },
  { value: "discord", label: "Discord" },
  { value: "twitch", label: "Twitch" },
  { value: "reddit", label: "Reddit" },
  { value: "github", label: "GitHub" },
  { value: "medium", label: "Medium" },
  { value: "vimeo", label: "Vimeo" },
  { value: "other", label: "Autre plateforme" },
];

type LegacySocialKey =
  | "linkedin"
  | "x"
  | "instagram"
  | "youtube"
  | "facebook"
  | "tiktok"
  | "whatsappGroup"
  | "whatsappChannel"
  | "telegramChannel";

interface LegacyLinkDefinition {
  id: string;
  name: string;
  platform: string;
  kind: SocialLinkKind;
  key: LegacySocialKey;
}

export const LEGACY_SOCIAL_LINKS: LegacyLinkDefinition[] = [
  { id: "linkedin", name: "LinkedIn", platform: "linkedin", kind: "profile", key: "linkedin" },
  { id: "x", name: "X", platform: "x", kind: "profile", key: "x" },
  { id: "instagram", name: "Instagram", platform: "instagram", kind: "profile", key: "instagram" },
  { id: "youtube", name: "YouTube", platform: "youtube", kind: "profile", key: "youtube" },
  { id: "facebook", name: "Facebook", platform: "facebook", kind: "profile", key: "facebook" },
  { id: "tiktok", name: "TikTok", platform: "tiktok", kind: "profile", key: "tiktok" },
  { id: "whatsapp-group", name: "Groupe WhatsApp", platform: "whatsapp", kind: "community", key: "whatsappGroup" },
  {
    id: "whatsapp-channel",
    name: "Chaîne WhatsApp",
    platform: "whatsapp",
    kind: "community",
    key: "whatsappChannel",
  },
  { id: "telegram-channel", name: "Canal Telegram", platform: "telegram", kind: "community", key: "telegramChannel" },
];

export function legacySocialLinks(socials: Partial<SocialsConfig>): SocialLinkConfig[] {
  return LEGACY_SOCIAL_LINKS.map((definition) => {
    let url = definition.key === "x" ? socials.x || socials.twitter || "" : socials[definition.key] || "";
    if (definition.id === "whatsapp-channel" && url === socials.whatsappGroup) url = "";
    return { ...definition, url, enabled: Boolean(url) };
  });
}

export function normalizeSocialLinks(value: unknown, legacy: Partial<SocialsConfig>): SocialLinkConfig[] {
  if (!Array.isArray(value)) return legacySocialLinks(legacy);
  return value.flatMap((item): SocialLinkConfig[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const link = item as Partial<SocialLinkConfig>;
    if (typeof link.id !== "string" || !link.id.trim() || typeof link.name !== "string" || !link.name.trim()) return [];
    return [
      {
        id: link.id.trim(),
        name: link.name.trim(),
        url: typeof link.url === "string" ? link.url.trim() : "",
        platform: typeof link.platform === "string" && link.platform.trim() ? link.platform.trim() : "other",
        kind: link.kind === "community" ? "community" : "profile",
        enabled: link.enabled !== false,
      },
    ];
  });
}

export function isPublicSocialUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function activeSocialLinks(links: readonly SocialLinkConfig[]): SocialLinkConfig[] {
  const seen = new Set<string>();
  return links.filter((link) => {
    if (!link.enabled || !isPublicSocialUrl(link.url) || seen.has(link.url)) return false;
    seen.add(link.url);
    return true;
  });
}

export function syncSocialLinksToLegacy(config: SystemConfig): SystemConfig {
  const links = activeSocialLinks(config.socials.links);
  const urlFor = (id: string) => links.find((link) => link.id === id)?.url ?? "";
  const whatsappGroup = urlFor("whatsapp-group");

  return {
    ...config,
    socials: {
      ...config.socials,
      linkedin: urlFor("linkedin"),
      x: urlFor("x"),
      twitter: urlFor("x"),
      instagram: urlFor("instagram"),
      youtube: urlFor("youtube"),
      facebook: urlFor("facebook"),
      tiktok: urlFor("tiktok"),
      whatsappGroup,
      whatsappChannel: urlFor("whatsapp-channel"),
      telegramChannel: urlFor("telegram-channel"),
    },
    homeShowcase: {
      ...config.homeShowcase,
      community: {
        ...config.homeShowcase.community,
        whatsappGroupLink: whatsappGroup,
      },
    },
  };
}
