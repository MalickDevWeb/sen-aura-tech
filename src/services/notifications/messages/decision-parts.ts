/** Morceaux communs des messages de décision (salutation, motif, signature, accès à l'espace). Fonctions pures. */
import { PORTAL_URL } from "./account";

/** Adresse de l'espace personnel (connexion avec le numéro et le code PIN). */
export const SPACE_URL = `${PORTAL_URL}/espace`;

export const SIGNATURE = "L'équipe SEN AURA TECH";
export const hello = (name?: string | null) => `Bonjour *${(name || "").trim() || "à vous"}* 👋`;
export const reasonLine = (reason?: string | null) => (reason?.trim() ? `\n📝 *Motif :* ${reason.trim()}\n` : "");
export const join = (...parts: string[]) => parts.join("\n");

/**
 * Rappel commun : se connecter avec ce numéro ; sans compte, le créer avec ce même numéro puis nous répondre, car
 * l'équipe relie elle-même le dossier au compte (le numéro n'est pas vérifié à l'inscription).
 */
export const accessLines = (space: string) =>
  join(
    `👉 Connectez-vous sur ${SPACE_URL} avec ce numéro.`,
    `Pas encore de compte ? Créez-le avec *ce même numéro*, puis répondez-nous ici : nous activerons votre espace ${space}.`,
  );
