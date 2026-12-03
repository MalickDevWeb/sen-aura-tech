/** Sections « Identité » : Branding, Contacts, Réseaux sociaux, Équipe dirigeante. */
import { Building2, Phone, Scale, Share2, Users, Eye } from "lucide-react";
import { type SystemConfig, type TeamMemberItem } from "@/config/system-config";
import { setAt } from "../configPath";
import type { SectionDef } from "../types";

export const brandingSection: SectionDef = {
  id: "branding",
  label: "Identité de marque",
  icon: Building2,
  description:
    "Nom, slogan et vision repris dans l'en-tête, le pied de page, les factures et les pages institutionnelles.",
  roots: ["branding"],
  groups: [
    {
      title: "Nom et signature",
      fields: [
        { kind: "text", path: "branding.name", label: "Nom officiel de l'entreprise" },
        { kind: "text", path: "branding.acronym", label: "Acronyme court" },
        {
          kind: "text",
          path: "branding.tagline",
          label: "Devise",
          hint: "Ex. INNOVER • CONNECTER • TRANSFORMER",
          wide: true,
        },
        { kind: "text", path: "branding.slogan", label: "Slogan développé", wide: true },
        { kind: "textarea", path: "branding.vision", label: "Vision et mission", rows: 3 },
      ],
    },
    {
      title: "Logo des documents",
      description:
        "Logo imprimé sur les factures, reçus, devis et certificats. Laisser vide pour utiliser le logo officiel.",
      fields: [
        {
          kind: "image",
          path: "branding.logoUrl",
          label: "Logo (PNG transparent recommandé)",
          folder: "sen_aura_tech_branding",
          hint: "Format horizontal ou empilé, fond transparent. Envoyé sur Cloudinary.",
        },
      ],
    },
    {
      title: "Bandeau d'annonce",
      description: "Message affiché tout en haut du site public.",
      toggle: { kind: "toggle", path: "branding.topBanner.enabled", label: "Afficher le bandeau" },
      fields: [
        { kind: "text", path: "branding.topBanner.text", label: "Message du bandeau", wide: true },
        { kind: "text", path: "branding.topBanner.badge", label: "Badge", hint: "Ex. NOUVEAU, OFFRE" },
      ],
    },
  ],
};

export const legalSection: SectionDef = {
  id: "legal",
  label: "Informations légales",
  icon: Scale,
  description:
    "Reprises dans les mentions légales, la politique de confidentialité, les conditions générales et sur les factures. Un champ laissé vide n'est jamais affiché.",
  roots: ["legal"],
  groups: [
    {
      title: "Entreprise",
      fields: [
        { kind: "text", path: "legal.companyName", label: "Raison sociale" },
        {
          kind: "text",
          path: "legal.legalForm",
          label: "Forme juridique",
          hint: "Ex. SARL, SUARL, entreprise individuelle",
        },
        { kind: "text", path: "legal.headOffice", label: "Siège social", wide: true },
        { kind: "text", path: "legal.ninea", label: "NINEA", hint: "Imprimé sur les factures" },
        { kind: "text", path: "legal.rccm", label: "RCCM", hint: "Imprimé sur les factures" },
        { kind: "text", path: "legal.publicationDirector", label: "Directeur de la publication" },
        {
          kind: "text",
          type: "email",
          path: "legal.dataProtectionEmail",
          label: "E-mail « données personnelles »",
          hint: "Pour les demandes d'accès ou de suppression",
        },
      ],
    },
    {
      title: "Hébergement du site",
      fields: [
        { kind: "text", path: "legal.hostName", label: "Hébergeur" },
        { kind: "text", path: "legal.hostAddress", label: "Adresse de l'hébergeur", wide: true },
      ],
    },
  ],
};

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

export const leadershipSection: SectionDef = {
  id: "leadership",
  label: "Équipe dirigeante",
  icon: Users,
  description: "Cofondateurs et dirigeants présentés sur la page Partenaires.",
  roots: ["leadership"],
  groups: [
    {
      title: "En-tête de la section",
      toggle: { kind: "toggle", path: "leadership.enabled", label: "Afficher sur le site" },
      fields: [
        { kind: "text", path: "leadership.eyebrow", label: "Surtitre", hint: "Non affiché actuellement." },
        { kind: "text", path: "leadership.title", label: "Titre" },
        { kind: "textarea", path: "leadership.subtitle", label: "Sous-titre", rows: 2 },
      ],
    },
    {
      title: "Membres",
      description: "L'ordre de la liste est celui de l'affichage. Un membre masqué reste enregistré.",
      collection: {
        path: "leadership.items",
        itemName: "membre",
        addLabel: "Ajouter un membre",
        empty: { title: "Aucun membre", text: "Ajoutez les dirigeants à présenter sur le site." },
        reorder: true,
        normalize: (items: TeamMemberItem[]) => items.map((m, i) => ({ ...m, order: i + 1 })),
        flags: [{ key: "active", onLabel: "Visible", offLabel: "Masqué", icon: Eye, defaultOn: true }],
        newItem: (items) => ({
          id: `team-${Date.now()}`,
          name: "",
          role: "",
          focus: "",
          avatar: "",
          email: "",
          phone: "+221 ",
          active: true,
          order: items.length + 1,
        }),
        summary: (m: TeamMemberItem) => ({
          title: m.name,
          subtitle: [m.role, m.focus].filter(Boolean).join(" — "),
          image: m.avatar,
        }),
        fields: [
          {
            kind: "image",
            path: "avatar",
            label: "Photo",
            folder: "sen_aura_tech_leadership",
            hint: "Photo réelle du dirigeant (JPG, PNG ou WebP). Elle est envoyée sur Cloudinary.",
          },
          { kind: "text", path: "name", label: "Nom complet", required: true },
          { kind: "text", path: "role", label: "Fonction", required: true },
          { kind: "textarea", path: "focus", label: "Missions et périmètre", rows: 2 },
          {
            kind: "textarea",
            path: "bio",
            label: "Présentation complète",
            rows: 6,
            hint: "Affichée quand on clique sur la carte du membre sur le site.",
            wide: true,
          },
          {
            kind: "list",
            path: "expertises",
            label: "Domaines d'expertise",
            placeholder: "Ex : Architecture cloud",
            wide: true,
          },
          {
            kind: "list",
            path: "achievements",
            label: "Parcours & réalisations",
            placeholder: "Ex : 5 ans d'expérience en cybersécurité",
            wide: true,
          },
          { kind: "text", path: "quote", label: "Citation / vision", wide: true },
          {
            kind: "text",
            path: "tagline",
            label: "Sous-titre de sa page",
            hint: "Ex. Ingénieur passionné • Développeur • Innovateur",
          },
          { kind: "textarea", path: "vision", label: "Sa vision", rows: 3 },
          {
            kind: "list",
            path: "domains",
            label: "Grands domaines",
            hint: "Les 4 premiers sont affichés sur sa page (les suivants restent enregistrés).",
          },
          {
            kind: "list",
            path: "highlights",
            label: "Chiffres clés",
            hint: "Une ligne par chiffre : valeur|libellé (ex. +10 000|Jeunes inspirés). Les 3 premiers sont affichés.",
          },
          { kind: "text", path: "videoUrl", label: "Vidéo de présentation (lien https, facultatif)" },
          { kind: "text", type: "tel", path: "phone", label: "Téléphone (facultatif)" },
          { kind: "text", type: "email", path: "email", label: "E-mail (facultatif)" },
          { kind: "text", type: "url", path: "linkedin", label: "LinkedIn (facultatif)", wide: true },
        ],
      },
    },
  ],
};
