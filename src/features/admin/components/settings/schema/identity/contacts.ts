/** Sections « Contacts » et « Réseaux sociaux ». */
import { Phone, Share2 } from "lucide-react";
import type { SystemConfig } from "@/config/system-config";
import { setAt } from "../../configPath";
import type { SectionDef } from "../../types";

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

/** Le lien du groupe WhatsApp alimente aussi la chaîne et le bloc Communauté. */
const setWhatsappGroup = (cfg: SystemConfig, v: string) =>
  setAt(
    setAt(setAt(cfg, "socials.whatsappGroup", v), "socials.whatsappChannel", v),
    "homeShowcase.community.whatsappGroupLink",
    v,
  );

export const socialsSection: SectionDef = {
  id: "socials",
  label: "Réseaux sociaux",
  icon: Share2,
  description: "Liens repris dans l'en-tête, le pied de page, la Communauté et l'Academy.",
  roots: ["socials", "homeShowcase.community"],
  groups: [
    {
      title: "Profils officiels",
      fields: [
        { kind: "text", type: "url", path: "socials.linkedin", label: "LinkedIn" },
        {
          kind: "text",
          type: "url",
          path: "socials.twitter",
          label: "X (Twitter)",
          apply: (cfg, v) => setAt(setAt(cfg, "socials.twitter", v), "socials.x", v),
        },
        { kind: "text", type: "url", path: "socials.instagram", label: "Instagram" },
        { kind: "text", type: "url", path: "socials.youtube", label: "YouTube" },
        { kind: "text", type: "url", path: "socials.facebook", label: "Facebook" },
      ],
    },
    {
      title: "Communauté WhatsApp",
      description:
        "Le lien permet de rejoindre le groupe officiel ; il sert aussi à générer le QR code quand aucune image n'est fournie.",
      fields: [
        {
          kind: "text",
          type: "url",
          path: "socials.whatsappGroup",
          label: "Lien du groupe WhatsApp",
          placeholder: "https://chat.whatsapp.com/…",
          wide: true,
          apply: setWhatsappGroup,
        },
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
