/**
 * Données de démo de l'Équipe : rôles MODÈLES (copiables, jamais modifiés) et délégation « Support client » du
 * compte TEST Équipe Support (771 000 012). Permissions seulement sur des ressources NON réservées.
 */
import { normalizePermissions, type TeamAction, type TeamPermission } from "@/domains/identite";
import type { MockDbData } from "../../db";
import { PERMISSIONS_CATALOG } from "./catalogue";
import type { MockDelegation, MockTeamRole, MockTeamState } from "./state";

type Grid = Record<string, TeamAction[]>;

const ALL_READ: Grid = Object.fromEntries(
  PERMISSIONS_CATALOG.filter((r) => !r.reserved && r.actions.includes("lire")).map((r) => [r.id, ["lire"]]),
);

const TEMPLATES: [slug: string, name: string, description: string, grid: Grid][] = [
  [
    "academy",
    "Responsable Academy",
    "Formations, inscriptions et suivi des reversements aux formateurs.",
    {
      "academy.formations": ["lire", "creer", "modifier", "supprimer"],
      "academy.inscriptions": ["lire", "valider"],
      "academy.reversements": ["lire"],
    },
  ],
  [
    "animateur",
    "Animateur de session",
    "Met à jour les formations et voit les inscrits.",
    { "academy.formations": ["lire", "modifier"], "academy.inscriptions": ["lire"] },
  ],
  [
    "profils",
    "Validation des profils",
    "Valide les profils métier et la certification des prestataires.",
    {
      "identite.profils": ["lire", "valider"],
      "identite.comptes": ["lire"],
      "prestations.prestataires": ["lire", "valider"],
    },
  ],
  [
    "interventions",
    "Coordinateur interventions",
    "Publie, suit et interrompt les missions des prestataires.",
    {
      "prestations.missions": ["lire", "creer", "modifier", "supprimer"],
      "prestations.reservations": ["lire"],
      "prestations.prestataires": ["lire"],
    },
  ],
  [
    "devis",
    "Chargé des devis",
    "Étudie les demandes et publie les propositions.",
    { "devis.devis": ["lire", "modifier"], "partenaires.projets": ["lire"] },
  ],
  [
    "boutique",
    "Modération boutique et avis",
    "Modère les produits, suit les commandes et les avis.",
    {
      "commerce.produits": ["lire", "modifier", "supprimer"],
      "commerce.commandes": ["lire"],
      "avis.avis": ["lire", "valider"],
      "avis.fiabilite": ["lire"],
    },
  ],
  [
    "support",
    "Support client",
    "Traite les tickets du support et retrouve les comptes.",
    { "support.tickets": ["lire", "modifier"], "identite.comptes": ["lire"] },
  ],
  [
    "finance",
    "Finance",
    "Confirme les paiements et traite les reversements.",
    {
      "paiements.paiements": ["lire", "modifier", "supprimer", "valider"],
      "paiements.reversements": ["lire", "valider"],
      "academy.reversements": ["lire", "valider"],
      "ambassadeurs.retraits": ["lire", "valider"],
      "documents.factures": ["lire"],
    },
  ],
  [
    "contenu",
    "Contenu du site",
    "Met à jour le contenu et les visuels du site public et consulte le vivier de talents.",
    { "contenu.site": ["modifier"], "contenu.visuels": ["lire", "modifier"], "contenu.talents": ["lire"] },
  ],
  [
    "recrutement",
    "Recrutement",
    "Publie les offres et étudie les candidatures (vivier, offres, bénévolat, participation).",
    { "contenu.recrutement": ["lire", "creer", "modifier"], "contenu.talents": ["lire", "modifier"] },
  ],
  ["auditeur", "Auditeur", "Lecture de tout ce qui n'est pas réservé au super-administrateur.", ALL_READ],
];

function permissionsOf(grid: Grid): TeamPermission[] {
  const flat = Object.entries(grid).flatMap(([resource, actions]) => actions.map((action) => ({ resource, action })));
  const res = normalizePermissions(flat, PERMISSIONS_CATALOG);
  if ("problem" in res) throw new Error(`Rôle modèle invalide : ${JSON.stringify(res.problem)}`);
  return res.permissions;
}

const SEEDED_AT = "2026-01-05T09:00:00.000Z";
export const SUPPORT_TEMPLATE_ID = "role-tpl-support";

export function seedTeam(db: MockDbData): MockTeamState {
  const roles: MockTeamRole[] = TEMPLATES.map(([slug, name, description, grid]) => ({
    id: `role-tpl-${slug}`,
    name,
    description,
    permissions: permissionsOf(grid),
    template: true,
    status: "ACTIF",
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  }));
  const delegations: MockDelegation[] = db.users.some((u) => u.id === "usr-test-equipe")
    ? [
        {
          id: "deleg-test-support",
          userId: "usr-test-equipe",
          roleId: SUPPORT_TEMPLATE_ID,
          scope: { type: "ALL" },
          startsAt: new Date(Date.now() - 10 * 86400000).toISOString(),
          endsAt: null,
          status: "ACTIVE",
          grantedBy: "usr-test-admin",
          createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        },
      ]
    : [];
  return { roles, delegations };
}
