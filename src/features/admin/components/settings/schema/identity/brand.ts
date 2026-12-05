/** Sections « Identité de marque » et « Mentions légales ». */
import { Building2, Scale } from "lucide-react";
import type { SectionDef } from "../../types";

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
        {
          kind: "text",
          path: "legal.cdpDeclaration",
          label: "N° de déclaration CDP",
          hint: "Récépissé de la Commission de Protection des Données Personnelles",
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
