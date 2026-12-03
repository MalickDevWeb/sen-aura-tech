/**
 * `Idempotency-Key` côté faux serveur : même règle que l'API réelle.
 * - Même clé + même route + même compte + même corps → la réponse de la première fois est renvoyée telle quelle
 *   (aucune deuxième commande, aucun deuxième paiement).
 * - Même clé réutilisée avec un autre corps → 422.
 * - Seules les réussites sont mémorisées : après un refus (stock, solde…), un nouvel essai est rejoué.
 */
import { requestFingerprint } from "../idempotence";
import type { HttpMethod } from "../types";
import type { MockResponse } from "./router";

const MAX_ENTRIES = 500;
const store = new Map<string, { fingerprint: string; response: MockResponse }>();

interface IdempotentCall {
  key: string | undefined;
  method: HttpMethod;
  path: string;
  body: unknown;
  account: string;
}

const storeKey = (c: IdempotentCall) => `${c.account}|${c.key}`;

/** Réponse déjà donnée pour cette clé (ou 422 si la clé a servi à un autre envoi) ; null sinon. */
export function replayIdempotent(call: IdempotentCall): MockResponse | null {
  if (!call.key || call.method === "GET") return null;
  const known = store.get(storeKey(call));
  if (!known) return null;
  if (known.fingerprint !== requestFingerprint(call.method, call.path, call.body, call.account)) {
    return {
      status: 422,
      body: { success: false, error: "Cette clé d'idempotence a déjà servi pour une autre opération." },
    };
  }
  return known.response;
}

/** Mémorise la réponse réussie d'un envoi portant une clé. */
export function rememberIdempotent(call: IdempotentCall, response: MockResponse): void {
  const status = response.status ?? 200;
  if (!call.key || call.method === "GET" || status < 200 || status >= 300) return;
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string);
  store.set(storeKey(call), {
    fingerprint: requestFingerprint(call.method, call.path, call.body, call.account),
    response,
  });
}
