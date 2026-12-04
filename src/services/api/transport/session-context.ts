/**
 * Ce que la couche réseau sait de la session courante — sans aucun jeton.
 *
 * La session est portée par des cookies httpOnly (`sat_session`, `sat_consultation`) que le navigateur renvoie seul
 * (`credentials: "include"`) : le JavaScript ne les voit jamais. Le transport a seulement besoin de deux faits,
 * recopiés depuis les réponses de connexion et de `GET /api/auth/session` (endpoints/auth.ts) :
 * - le compte de la session : portée des clés d'idempotence (deux sessions n'obtiennent jamais la même clé) ;
 * - `readOnly` : consultation « Voir comme » en cours (un 403 prévient alors le bandeau de consultation).
 */
export interface SessionContext {
  accountId: string | null;
  readOnly: boolean;
}

const ANONYMOUS: SessionContext = { accountId: null, readOnly: false };

let current: SessionContext = ANONYMOUS;
/** Numéro de la session ouverte dans l'onglet : change à chaque connexion, déconnexion ou changement de compte. */
let generation = 0;

/**
 * Met à jour la session connue du transport. `renewed` : une NOUVELLE session vient d'être ouverte (connexion,
 * inscription), même pour le compte déjà connu ; une relecture de la même session ne change rien.
 */
export function setSessionContext(next: SessionContext | null, renewed = false): void {
  const value = next ? { accountId: next.accountId || null, readOnly: !!next.readOnly } : ANONYMOUS;
  if (renewed || value.accountId !== current.accountId || value.readOnly !== current.readOnly) generation++;
  current = value;
}

export function getSessionContext(): SessionContext {
  return current;
}

/** Portée des clés d'idempotence : la session ouverte (compte + numéro de session), « anonyme » sans session. */
export function sessionScope(): string {
  return current.accountId ? `${current.accountId}#${generation}` : `anonyme#${generation}`;
}
