/**
 * Fiche Marketplace du prestataire : active seulement si son profil PROFESSIONAL est ACTIVE et qu'un abonnement
 * (ou un essai) est en cours. Une fiche suspendue, en attente ou dont l'abonnement est échu ne peut pas accepter
 * de mission (api/contracts/v1/prestations.yaml, `pro.missions.accept`, M3/M4).
 */
import type { MockDbData } from "../../db";

export const FICHE_INACTIVE_MESSAGE =
  "Votre fiche Marketplace est suspendue ou en attente : vous ne pouvez pas accepter de mission pour le moment.";
/** Code joint à la réponse 403 pour que l'écran propose le lien vers l'abonnement. */
export const FICHE_INACTIVE_CODE = "FICHE_INACTIVE";

const future = (iso?: string | null) => !iso || Date.parse(iso) > Date.now();

/** Vrai si le compte a un profil PROFESSIONAL non actif ou sans abonnement en cours (comptes sans profil : actifs). */
export function ficheInactive(d: MockDbData, userId: string): boolean {
  const row = d.profiles.find((p) => p.user_id === userId && p.profile_type === "PROFESSIONAL");
  if (!row) return false;
  if (row.status !== "ACTIVE") return true;
  if (!row.subscriptions.length) return false;
  return !row.subscriptions.some(
    (s) => (s.status === "ACTIVE" && future(s.expires_at)) || (s.status === "TRIAL" && future(s.trial_ends_at)),
  );
}
