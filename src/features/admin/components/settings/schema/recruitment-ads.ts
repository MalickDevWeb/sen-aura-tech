import { Eye, Megaphone } from "lucide-react";
import type { RecruitmentSponsorAdItem } from "@/config/system-config/types-recruitment-ads";
import type { CollectionDef, SectionDef } from "../types";

const newSponsorAd = (): RecruitmentSponsorAdItem => ({
  id: `pub-${Date.now()}`,
  enabled: true,
  badge: "Sponsorisé",
  title: "",
  description: "",
  ctaLabel: "En savoir plus",
  ctaUrl: "",
  imageUrl: "",
});

const sponsorsCollection: CollectionDef = {
  path: "recruitmentAds.sponsors",
  itemName: "publicité sponsorisée",
  addLabel: "Ajouter une publicité",
  empty: {
    title: "Aucune publicité sponsorisée",
    text: "Ajoutez des encarts sponsorisés (entreprises, abonnés, partenaires) à afficher sur la page Nos offres.",
  },
  reorder: true,
  flags: [{ key: "enabled", onLabel: "Active", offLabel: "Masquée", icon: Eye, defaultOn: true }],
  prepare: (item: RecruitmentSponsorAdItem) => ({ ...item, enabled: item.enabled !== false }),
  newItem: newSponsorAd,
  duplicate: (item: RecruitmentSponsorAdItem) => ({
    ...item,
    id: `pub-${Date.now()}`,
    title: `${item.title} (copie)`,
  }),
  summary: (s: RecruitmentSponsorAdItem) => ({
    title: s.title || "Publicité sans titre",
    subtitle: s.description,
    meta: s.badge || "Sponsorisé",
    image: s.imageUrl,
  }),
  fields: [
    { kind: "text", path: "badge", label: "Badge", placeholder: "Ex. Sponsorisé · Partenaire" },
    { kind: "text", path: "title", label: "Titre de la publicité", required: true, wide: true },
    { kind: "textarea", path: "description", label: "Texte accrocheur", required: true, rows: 3, wide: true },
    { kind: "text", path: "ctaLabel", label: "Texte du bouton", placeholder: "Ex. Contacter sur WhatsApp" },
    {
      kind: "text",
      path: "ctaUrl",
      label: "Lien cible (facultatif — vide = WhatsApp pré-rempli)",
      placeholder: "https://...",
    },
    { kind: "image", path: "imageUrl", label: "Visuel (facultatif)", folder: "sen_aura_tech_uploads", wide: true },
  ],
};

export const recruitmentAdsSection: SectionDef = {
  id: "recruitmentAds",
  label: "Publicités & CV Pro (Offres)",
  icon: Megaphone,
  description: "Monétisez la page Nos offres avec le service CV Pro + Lettre et des encarts sponsorisés.",
  roots: ["recruitmentAds"],
  groups: [
    {
      title: "Service payant « CV Professionnel + Lettre de motivation »",
      description:
        "Attire les candidats qui consultent les offres et redirige vers votre WhatsApp avec le titre du poste.",
      fields: [
        {
          kind: "toggle",
          path: "recruitmentAds.cvServiceEnabled",
          label: "Afficher la publicité CV Pro + Lettre sur Nos offres",
        },
        {
          kind: "text",
          path: "recruitmentAds.cvServiceBadge",
          label: "Badge",
          placeholder: "Service Carrière SEN AURA TECH",
        },
        { kind: "text", path: "recruitmentAds.cvServiceTitle", label: "Titre principal", wide: true },
        {
          kind: "textarea",
          path: "recruitmentAds.cvServiceSubtitle",
          label: "Description / accroche",
          rows: 3,
          wide: true,
        },
        {
          kind: "text",
          path: "recruitmentAds.cvServicePriceLabel",
          label: "Mention tarifaire",
          placeholder: "À partir de 3 000 FCFA",
        },
        { kind: "text", path: "recruitmentAds.cvServiceCtaLabel", label: "Texte du bouton WhatsApp" },
        {
          kind: "text",
          path: "recruitmentAds.cvServiceWhatsappMessage",
          label: "Début du message WhatsApp pré-rempli",
          wide: true,
        },
      ],
    },
    {
      title: "Encarts Sponsorisés & Abonnés",
      description: "Activez des publicités payantes pour vos partenaires ou abonnés sur la page Nos offres.",
      fields: [
        {
          kind: "toggle",
          path: "recruitmentAds.sponsorsEnabled",
          label: "Afficher les publicités sponsorisées actives",
        },
      ],
      collection: sponsorsCollection,
    },
  ],
};
