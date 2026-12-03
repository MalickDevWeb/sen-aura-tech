/** Section « Équipe dirigeante ». */
import { Users, Eye } from "lucide-react";
import type { TeamMemberItem } from "@/config/system-config";
import type { SectionDef } from "../../types";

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
