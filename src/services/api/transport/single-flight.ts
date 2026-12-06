/**
 * Lectures partagées : deux GET identiques lancés en même temps (même adresse, mêmes en-têtes, même session)
 * n'envoient qu'une seule requête au serveur. Exemple : à l'ouverture d'un espace, le store et le tableau de bord
 * demandent tous deux la liste des produits.
 *
 * Rien n'est mis en cache : dès que la réponse arrive, l'appel suivant repart vers le serveur.
 * Chaque appelant reçoit sa propre copie de la réponse (l'un ne peut pas modifier les données de l'autre).
 * Les appels qui fournissent leur propre `signal` (annulables) ne sont jamais partagés.
 */
import type { ApiRequest, ApiResult } from "./types";
import { buildUrl } from "./types";

const enCours = new Map<string, Promise<ApiResult<unknown>>>();

/** Copie profonde ; repli JSON sur les navigateurs sans `structuredClone` (Safari < 15.4, Chrome < 98). */
function cloner<T>(data: T): T {
  return typeof structuredClone === "function" ? structuredClone(data) : (JSON.parse(JSON.stringify(data)) as T);
}

function copie<T>(res: ApiResult<T>): ApiResult<T> {
  return { ...res, data: res.data == null ? res.data : cloner(res.data) };
}

/** Envoie la lecture, ou se joint à la même lecture déjà en cours. */
export function sharedGet<T>(req: ApiRequest, scope: string, send: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  if (req.method !== "GET" || req.signal) return send();
  const cle = JSON.stringify([scope, buildUrl(req.path, req.query), req.headers || {}]);
  let promesse = enCours.get(cle) as Promise<ApiResult<T>> | undefined;
  if (!promesse) {
    promesse = send().finally(() => enCours.delete(cle));
    enCours.set(cle, promesse as Promise<ApiResult<unknown>>);
  }
  return promesse.then(copie);
}
