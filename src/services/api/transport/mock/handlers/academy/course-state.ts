/**
 * Academy (faux serveur) : état d'une formation et droit de publier.
 * - Profil formateur non actif (PENDING, SUSPENDED, ou sans abonnement en cours) : ni création ni publication (403),
 *   ses formations sont masquées du catalogue (les inscrits gardent l'accès). L'admin passe toujours.
 * - Formation archivée (supprimée alors qu'elle avait des inscriptions) : plus modifiable ni publiable (409).
 */
import type { MockCourse, MockDbData } from "../../db";
import { fail, type MockContext, type MockResponse } from "../../router";

export const COURSE_ARCHIVED = "Cette formation est archivée : elle ne peut plus être modifiée ni publiée.";
export const TRAINER_INACTIVE =
  "Votre profil formateur n'est pas actif (en attente de validation, abonnement expiré ou suspendu) : vous ne pouvez pas créer ni publier de formation pour le moment.";

export const isArchived = (c: MockCourse) => !!c.archivedAt;

/** Profil FORMATEUR actif avec un abonnement en cours ; un compte sans profil formateur (ex. Academy) n'est pas bloqué. */
export function trainerActive(data: MockDbData, ownerId: string): boolean {
  const row = data.profiles.find((p) => p.user_id === ownerId && p.profile_type === "FORMATEUR");
  if (!row) return true;
  const now = Date.now();
  const running = row.subscriptions.some((s) => {
    const end = s.status === "ACTIVE" ? s.expires_at : s.status === "TRIAL" ? s.trial_ends_at : undefined;
    return end === undefined ? false : !end || Date.parse(end) > now;
  });
  return row.status === "ACTIVE" && running;
}

/** 403 si la session (hors admin) n'a pas de profil formateur actif. */
export function refuseInactiveTrainer(ctx: MockContext): MockResponse | null {
  if (ctx.session?.role === "ADMIN" || trainerActive(ctx.db, ctx.user!.id)) return null;
  return fail(403, TRAINER_INACTIVE);
}

/** Formation visible au catalogue : publiée, non archivée, formateur actif. */
export const inCatalog = (data: MockDbData, c: MockCourse) =>
  c.status === "PUBLIE" && !isArchived(c) && trainerActive(data, c.ownerId);
