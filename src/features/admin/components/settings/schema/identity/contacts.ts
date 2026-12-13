/** Sections « Contacts » et « Réseaux sociaux ». */
import { Phone, Share2 } from "lucide-react";
import { setAt } from "../../configPath";
import type { SectionDef } from "../../types";
import { socialLinksCollection } from "./social-links-collection";

export const contactsSection: SectionDef = {
  id: "contacts",
  label: "Contacts et siège",
  icon: Phone,
  description: "Coordonnées officielles affichées dans le pied de page, le bandeau et les liens d'assistance WhatsApp.",
  roots: ["contacts"],
  groups: [
    {
      title: "Téléphone et e-mail",
      fields: [
        { kind: "text", type: "tel", path: "contacts.phone", label: "Téléphone standard" },
        { kind: "text", type: "tel", path: "contacts.whatsapp", label: "WhatsApp Business / support" },
        { kind: "text", type: "email", path: "contacts.email", label: "E-mail principal" },
        { kind: "text", type: "email", path: "contacts.supportEmail", label: "E-mail support technique" },
      ],
    },
    {
      title: "Adresse et horaires",
      fields: [
        { kind: "text", path: "contacts.address", label: "Adresse du siège", wide: true },
        { kind: "text", path: "contacts.openingHours", label: "Horaires d'ouverture", wide: true },
      ],
    },
  ],
};

export const socialsSection: SectionDef = {
  id: "socials",
  label: "Réseaux sociaux",
  icon: Share2,
  description:
    "Ajoutez et gérez librement les réseaux, profils officiels et liens de communauté. Seuls les liens HTTPS actifs apparaissent sur le site.",
  roots: ["socials", "homeShowcase.community"],
  groups: [
    {
      title: "Réseaux et communautés",
      description:
        "Choisissez Profil officiel pour les comptes de la marque. Les profils actifs sont inclus dans les données SEO; les groupes et chaînes restent des liens communautaires.",
      collection: socialLinksCollection,
    },
    {
      title: "QR code de la communauté WhatsApp",
      description: "Si aucune image n'est fournie, le QR code est généré à partir du lien actif du groupe WhatsApp.",
      fields: [
        {
          kind: "image",
          path: "socials.whatsappQrCodeImage",
          label: "Image du QR code (facultatif)",
          folder: "sen_aura_tech_branding",
          hint: "Sans image, le QR code est généré automatiquement à partir du lien.",
          apply: (cfg, v) =>
            setAt(setAt(cfg, "socials.whatsappQrCodeImage", v), "homeShowcase.community.whatsappQrCodeImage", v),
        },
      ],
    },
  ],
};
