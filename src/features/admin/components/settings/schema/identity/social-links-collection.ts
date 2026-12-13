import { Eye } from "lucide-react";
import { SOCIAL_PLATFORM_OPTIONS, type SocialLinkConfig } from "@/config/system-config";
import type { CollectionDef } from "../../types";

const newId = () =>
  `social-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;

export const socialLinksCollection: CollectionDef = {
  path: "socials.links",
  itemName: "lien social",
  addLabel: "Ajouter un réseau ou un canal",
  empty: {
    title: "Aucun lien social",
    text: "Ajoutez un profil officiel ou un lien de communauté. Les liens désactivés ou sans URL restent invisibles.",
  },
  reorder: true,
  flags: [{ key: "enabled", onLabel: "Visible", offLabel: "Masqué", icon: Eye }],
  fields: [
    { kind: "text", path: "name", label: "Nom affiché", required: true, placeholder: "Ex. Threads, Groupe WhatsApp" },
    {
      kind: "select",
      path: "platform",
      label: "Plateforme (icône)",
      options: SOCIAL_PLATFORM_OPTIONS,
    },
    {
      kind: "select",
      path: "kind",
      label: "Type de lien",
      options: [
        { value: "profile", label: "Profil officiel (SEO)" },
        { value: "community", label: "Groupe / chaîne / communauté" },
      ],
    },
    {
      kind: "text",
      type: "url",
      path: "url",
      label: "Adresse du lien",
      hint: "Sans adresse HTTPS valide, le lien et son icône ne sont pas publiés.",
      httpsOnly: true,
      wide: true,
      placeholder: "https://…",
    },
  ],
  newItem: (): SocialLinkConfig => ({
    id: newId(),
    name: "",
    url: "",
    platform: "other",
    kind: "profile",
    enabled: false,
  }),
  duplicate: (item: SocialLinkConfig) => ({ ...item, id: newId(), enabled: false }),
  summary: (item: SocialLinkConfig) => ({
    title: item.name,
    subtitle: item.url || "Aucun lien — invisible sur le site",
    meta: item.kind === "community" ? "Communauté" : "Profil officiel",
    prefix: item.platform === "other" ? "Lien" : item.platform.slice(0, 2).toUpperCase(),
  }),
};
