/** Vitrine de l'accueil : notes « non affiché », en-tête commun et paire de champs d'un chiffre clé. */
import type { GroupDef, GroupNote } from "../../types";

export const NOT_SHOWN: GroupNote = { badge: "Non affiché actuellement" };
export const NOT_SHOWN_LIST: GroupNote = {
  badge: "Non affiché actuellement",
  text: "Cette section n'apparaît plus sur la page d'accueil. Les éléments de cette liste ne sont pas conservés après rechargement : les catalogues se gèrent depuis les onglets Pros, Boutique et Academy du tableau de bord.",
};

/** En-tête commun des anciennes sections de l'accueil (pros, boutique, academy). */
export const blockHeader = (root: string, opts: { viewAll?: boolean; subtitle?: boolean }): GroupDef => ({
  title: "En-tête de la section",
  note: NOT_SHOWN_LIST,
  toggle: { kind: "toggle", path: `${root}.enabled`, label: "Section active" },
  fields: [
    { kind: "text", path: `${root}.eyebrow`, label: "Surtitre" },
    { kind: "text", path: `${root}.title`, label: "Titre" },
    ...(opts.viewAll
      ? [{ kind: "text" as const, path: `${root}.viewAllText`, label: "Texte du bouton « Tout voir »" }]
      : []),
    ...(opts.subtitle ? [{ kind: "textarea" as const, path: `${root}.subtitle`, label: "Sous-titre", rows: 2 }] : []),
  ],
});

export const stat = (key: string, n: number) => [
  {
    kind: "text" as const,
    path: `homeShowcase.hero.stats.${key}Value`,
    label: `Chiffre ${n} — valeur`,
    hint: "Vide : ce chiffre n'est pas affiché.",
  },
  { kind: "text" as const, path: `homeShowcase.hero.stats.${key}Label`, label: `Chiffre ${n} — libellé` },
];
