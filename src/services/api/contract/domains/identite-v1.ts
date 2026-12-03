/**
 * Contrat API — Identité, routes nouvelles du backend Rust (`/api/v1/identite/...`).
 * Référence : api/contracts/v1/identite.yaml (id `nouveau.identite.modifierMonCompte`).
 *
 * « Mon compte » : le titulaire modifie son nom, son e-mail et sa région (remplace la branche « connecté » de
 * POST /api/db/users/sync). Le téléphone et le PIN ont leurs propres parcours (support, POST /api/auth/update-pin).
 *
 * Le schéma zod ci-dessous est LA règle de validation : formulaire « Mon compte » ET serveur.
 */
import type { EndpointSpec } from "../endpoints";
import { email, personName, shortText, z } from "@/shared/validation";

export const ACCOUNT_NO_CHANGE = "Aucune modification demandée.";
export const ACCOUNT_EMAIL_TAKEN = "Cette adresse email est déjà enregistrée sur un autre compte.";

/** Corps de PATCH /api/v1/identite/comptes/moi : chaque champ est facultatif, au moins un est fourni. */
export const accountUpdateSchema = z
  .object({
    fullName: personName("Le nom").optional(),
    /** Vide = e-mail inchangé */
    email: email(),
    region: shortText("La région", { min: 2, max: 60 }).optional(),
  })
  .refine((v) => v.fullName !== undefined || v.email !== undefined || v.region !== undefined, {
    message: ACCOUNT_NO_CHANGE,
    path: ["_form"],
  });

export type AccountUpdateInput = z.input<typeof accountUpdateSchema>;

export const IDENTITE_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.identite.modifierMonCompte",
    method: "PATCH",
    path: "/api/v1/identite/comptes/moi",
    auth: "user",
    request:
      "AccountUpdateInput { fullName? (lettres, 2–80), email? (valide, ≤ 160, minuscules ; vide = inchangé), region? (2–60, sans HTML ni SQL) } — au moins un champ (accountUpdateSchema)",
    response: "{ user: AccountDTO }",
    errors: [
      {
        status: 400,
        when: "Aucun champ (« Aucune modification demandée. ») ou champ invalide : `{ error, fieldErrors }`",
      },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Jeton « Voir comme » (écriture)" },
      { status: 409, when: "E-mail déjà enregistré sur un autre compte" },
    ],
    notes:
      "Le compte modifié est TOUJOURS celui de la session (aucun identifiant envoyé). Écran « Mon compte » de chaque espace " +
      "(même écran pour tous les rôles) ; la session affichée reprend le compte renvoyé. Action journalisée USER_UPDATED (champs modifiés).",
    status: "done",
    owner: "socle",
  },
];
