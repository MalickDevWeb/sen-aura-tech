/** Sections « Pilotage » : services ouverts aux visiteurs et sections de la page d'accueil. */
import { Eye, Handshake, LayoutList, Power } from "lucide-react";
import type { EcosystemPartnerItem } from "@/config/system-config";
import type { GroupDef, SectionDef } from "../types";

export const modulesSection: SectionDef = {
  id: "modules",
  label: "Services et modules",
  icon: Power,
  description:
    "Ouvrez ou fermez chaque service aux visiteurs. Un service fermé disparaît des menus et de l'accueil ; son adresse affiche « momentanément indisponible ». Les administrateurs gardent l'accès.",
  roots: ["modules"],
  groups: [
    {
      title: "Catalogues et programmes",
      fields: [
        {
          kind: "toggle",
          path: "modules.boutique",
          label: "Boutique",
          customize: { section: "modulePages", tab: "boutique" },
        },
        {
          kind: "toggle",
          path: "modules.marketplace",
          label: "Marketplace des pros",
          customize: { section: "modulePages", tab: "marketplace" },
        },
        {
          kind: "toggle",
          path: "modules.academy",
          label: "Academy",
          customize: { section: "modulePages", tab: "academy" },
        },
        {
          kind: "toggle",
          path: "modules.ambassadeurs",
          label: "Programme ambassadeurs",
          customize: { section: "modulePages", tab: "ambassadeurs" },
        },
        {
          kind: "toggle",
          path: "modules.partenaires",
          label: "Partenaires & écosystème",
          customize: { section: "modulePages", tab: "partenaires" },
        },
        {
          kind: "toggle",
          path: "modules.weeklyApps",
          label: "1 Semaine = 1 App",
          customize: { section: "modulePages", tab: "weeklyApps" },
        },
        {
          kind: "toggle",
          path: "modules.projects",
          label: "Projets & réalisations",
          customize: { section: "modulePages", tab: "projects" },
        },
        {
          kind: "toggle",
          path: "modules.donations",
          label: "Dons",
          customize: { section: "modulePages", tab: "donations" },
        },
      ],
    },
    {
      title: "Outils",
      fields: [
        {
          kind: "toggle",
          path: "modules.quotes",
          label: "Demandes de devis",
          hint: "Fermé : les boutons « Demander un devis » mènent à la page Contact.",
        },
        { kind: "toggle", path: "modules.aiAssistant", label: "Assistant IA" },
      ],
    },
  ],
};

const SECTION_LABELS: [key: string, label: string, defaultTitle: string][] = [
  ["services", "Nos pôles d'expertise", "Nos 6 pôles d'expertise"],
  ["about", "À quoi sert SEN AURA TECH ?", "À quoi sert SEN AURA TECH ?"],
  ["steps", "Comment ça marche ?", "Comment ça marche ?"],
  ["spaces", "Un espace pour chaque profil", "Un espace pour chaque profil"],
  ["why", "Pourquoi nous choisir", "Pourquoi choisir SEN AURA TECH ?"],
  ["team", "Équipe dirigeante", ""],
  ["faq", "Questions fréquentes", "Questions fréquentes"],
  ["cta", "Bandeau final", "Ensemble pour un avenir digital"],
];

const sectionGroup = ([key, label, defaultTitle]: (typeof SECTION_LABELS)[number]): GroupDef => ({
  title: label,
  toggle: { kind: "toggle", path: `homeSections.${key}.enabled`, label: "Afficher" },
  fields:
    key === "team"
      ? []
      : [
          {
            kind: "text",
            path: `homeSections.${key}.title`,
            label: "Titre",
            placeholder: defaultTitle,
            hint: "Vide : titre par défaut.",
          },
          ...(key === "cta"
            ? []
            : [
                {
                  kind: "textarea" as const,
                  path: `homeSections.${key}.subtitle`,
                  label: "Sous-titre",
                  rows: 2,
                  hint: "Vide : texte par défaut.",
                },
              ]),
        ],
});

export const homeSectionsSection: SectionDef = {
  id: "homeSections",
  label: "Sections de l'accueil",
  icon: LayoutList,
  description:
    "Affichez ou masquez chaque section de la page d'accueil et personnalisez son titre. Le bandeau principal (photo, titre, chiffres) se règle dans « Vitrine d'accueil ».",
  roots: ["homeSections"],
  groups: SECTION_LABELS.map(sectionGroup),
};

export const ecosystemSection: SectionDef = {
  id: "ecosystem",
  label: "Partenaires & ambassadeurs",
  icon: Handshake,
  description: "Page « Partenaires & écosystème » : logos des partenaires et liste des ambassadeurs.",
  roots: ["ecosystem"],
  groups: [
    {
      title: "Section « Nos partenaires »",
      fields: [
        { kind: "text", path: "ecosystem.partnersTitle", label: "Titre" },
        { kind: "textarea", path: "ecosystem.partnersSubtitle", label: "Sous-titre", rows: 2 },
      ],
    },
    {
      title: "Partenaires",
      collection: {
        path: "ecosystem.partners",
        itemName: "partenaire",
        addLabel: "Ajouter un partenaire",
        empty: {
          title: "Aucun partenaire affiché",
          text: "La page invite les entreprises à devenir partenaires tant que la liste est vide.",
        },
        reorder: true,
        flags: [{ key: "active", onLabel: "Affiché", offLabel: "Masqué", icon: Eye, defaultOn: true }],
        newItem: (): EcosystemPartnerItem => ({
          id: `pt-${Date.now()}`,
          name: "",
          logo: "",
          category: "Partenaire technologique",
          website: "",
          description: "",
          active: true,
        }),
        summary: (p: EcosystemPartnerItem) => ({
          title: p.name || "Sans nom",
          subtitle: p.description,
          image: p.logo || undefined,
          meta: p.category,
        }),
        fields: [
          { kind: "text", path: "name", label: "Nom", required: true },
          {
            kind: "select",
            path: "category",
            label: "Type de partenaire",
            options: [
              { value: "Partenaire technologique", label: "Partenaire technologique" },
              { value: "Institution", label: "Institution" },
              { value: "Client de référence", label: "Client de référence" },
              { value: "Formation & université", label: "Formation & université" },
              { value: "Revendeur / intégrateur", label: "Revendeur / intégrateur" },
              { value: "Média & communauté", label: "Média & communauté" },
            ],
          },
          { kind: "image", path: "logo", label: "Logo", folder: "sen_aura_tech_showcase" },
          { kind: "text", type: "url", path: "website", label: "Site web", placeholder: "https://" },
          { kind: "textarea", path: "description", label: "Description courte", rows: 2 },
        ],
      },
    },
    {
      title: "Section « Nos ambassadeurs »",
      description:
        "Liste les ambassadeurs validés (nom, ville, matricule, photo) avec un lien vers leur carte vérifiée. Jamais de téléphone ni d'e-mail.",
      toggle: { kind: "toggle", path: "ecosystem.showAmbassadors", label: "Afficher" },
      fields: [{ kind: "text", path: "ecosystem.ambassadorsTitle", label: "Titre" }],
    },
  ],
};
