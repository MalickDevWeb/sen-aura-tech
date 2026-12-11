/**
 * Section « Pages des services » : un onglet par service, ouvert par le bouton « Personnaliser » de
 * Services et modules (comme les réglages d'une extension WordPress). Bandeau de la page, message affiché quand le
 * service est fermé, et liens vers les autres réglages du même service.
 */
import { SlidersHorizontal } from "lucide-react";
import type { ModuleKey } from "@/config/system-config";
import type { GroupDef, SectionDef, SectionTab } from "../types";

type Link = NonNullable<GroupDef["links"]>[number];

interface PageDef {
  key: ModuleKey;
  label: string;
  /** Le bandeau (titre, sous-titre, photo) de la page est-il personnalisable ? */
  hero?: { title: string; subtitle: string };
  links?: Link[];
}

const PAGES: PageDef[] = [
  {
    key: "boutique",
    label: "Boutique",
    hero: { title: "Boutique SEN AURA", subtitle: "Matériel informatique, caméras, solaire et accessoires…" },
    links: [{ label: "Produits mis en avant sur l'accueil", section: "showcase", tab: "boutique" }],
  },
  {
    key: "academy",
    label: "Academy",
    hero: { title: "SEN AURA Academy", subtitle: "Apprenez. Progressez. Construisez votre carrière." },
    links: [
      { label: "Règles de l'Academy", section: "academy" },
      { label: "Formations mises en avant sur l'accueil", section: "showcase", tab: "academy" },
    ],
  },
  {
    key: "partenaires",
    label: "Partenaires",
    hero: {
      title: "Partenaires & Écosystème",
      subtitle: "Le réseau des partenaires, un laboratoire d'innovation et une communauté tech engagée.",
    },
    links: [{ label: "Partenaires", section: "ecosystem" }],
  },
  {
    key: "weeklyApps",
    label: "1 Semaine = 1 App",
    hero: { title: "1 Semaine = 1 Application", subtitle: "Chaque semaine, nos ingénieurs…" },
    links: [{ label: "Solutions de la semaine", section: "weekly_solutions" }],
  },
  { key: "projects", label: "Projets & réalisations" },
  { key: "donations", label: "Dons" },
  {
    key: "marketplace",
    label: "Marketplace",
    links: [{ label: "Prestataires mis en avant sur l'accueil", section: "showcase", tab: "pros" }],
  },
  { key: "ambassadeurs", label: "Ambassadeurs" },
];

const heroGroup = (p: PageDef, hero: NonNullable<PageDef["hero"]>): GroupDef => ({
  title: "Bandeau de la page",
  description: "Vide : texte ou photo par défaut.",
  fields: [
    { kind: "text", path: `modulePages.${p.key}.title`, label: "Titre", placeholder: hero.title },
    {
      kind: "textarea",
      path: `modulePages.${p.key}.subtitle`,
      label: "Sous-titre",
      rows: 2,
      placeholder: hero.subtitle,
    },
    {
      kind: "image",
      path: `modulePages.${p.key}.image`,
      label: "Photo du bandeau",
      folder: "sen_aura_tech_showcase",
      shape: "wide",
      wide: true,
    },
  ],
});

const tabOf = (p: PageDef): SectionTab => ({
  id: p.key,
  label: p.label,
  groups: [
    ...(p.hero ? [heroGroup(p, p.hero)] : []),
    {
      title: "Quand le service est fermé",
      fields: [
        {
          kind: "textarea",
          path: `modulePages.${p.key}.closedMessage`,
          label: "Message aux visiteurs",
          rows: 3,
          wide: true,
          placeholder: "Ce service est en cours d'amélioration et rouvrira très bientôt.",
        },
      ],
    },
    ...(p.links?.length ? [{ title: "Autres réglages de ce service", links: p.links }] : []),
  ],
});

export const modulePagesSection: SectionDef = {
  id: "modulePages",
  label: "Pages des services",
  icon: SlidersHorizontal,
  description:
    "Personnalisez la page de chaque service : bandeau (titre, sous-titre, photo), message affiché quand il est fermé, et accès direct à ses autres réglages.",
  roots: ["modulePages"],
  tabs: PAGES.map(tabOf),
};
