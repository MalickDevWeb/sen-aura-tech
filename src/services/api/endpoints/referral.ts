/**
 * Parrainage par lien d'ambassadeur (`?amb=<MATRICULE>`, QR code) : mémorisé 30 jours via @/shared/storage, puis joint
 * en `referrerCode` à l'inscription, au passage de commande et aux demandes de devis.
 * Le code est gardé DÈS l'arrivée (« non vérifié »), puis vérifié (GET /api/ambassadors/verify/:code) : un serveur lent
 * ou injoignable ne fait plus perdre le parrainage. Refus certain (code inconnu, ambassadeur non actif) : effacé.
 * Un code invalide ne bloque jamais rien (le serveur l'ignore).
 */
import { appStorage } from "@/shared/storage";
import {
  AMBASSADOR_LINK_PARAM,
  AMBASSADOR_REFERRER_STORAGE_KEY,
  REFERRER_TTL_DAYS,
  normalizeReferrerCode,
  type AmbassadorReferrer,
} from "../contract/domains/ambassadors";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toAmbassadorPublicCard } from "../mappers/ambassadors";

const DAY_MS = 86_400_000;

/** Mémorise le parrain (matricule VÉRIFIÉ et actif) pour les inscriptions, commandes et devis des 30 jours suivants. */
export function rememberAmbassadorReferrer(code: string, name?: string, at = new Date().toISOString()): void {
  const value: AmbassadorReferrer = { code, name: name || undefined, at };
  appStorage.local.setJSON(AMBASSADOR_REFERRER_STORAGE_KEY, value);
}

/** Garde un code pas encore vérifié (vérification lente ou serveur injoignable). */
function rememberUnverified(code: string, at = new Date().toISOString()): void {
  const value: AmbassadorReferrer = { code, at, unverified: true };
  appStorage.local.setJSON(AMBASSADOR_REFERRER_STORAGE_KEY, value);
}

export function clearAmbassadorReferrer(): void {
  appStorage.local.remove(AMBASSADOR_REFERRER_STORAGE_KEY);
}

/** Parrain mémorisé et encore valable (ou null). Joint en `referrerCode: readAmbassadorReferrer()?.code`. */
export function readAmbassadorReferrer(): AmbassadorReferrer | null {
  const saved = appStorage.local.getJSON<Partial<AmbassadorReferrer> | null>(AMBASSADOR_REFERRER_STORAGE_KEY, null);
  if (!saved) return null;
  const code = normalizeReferrerCode(saved.code);
  const at = Date.parse(String(saved.at || ""));
  if (!code || !Number.isFinite(at) || Date.now() - at > REFERRER_TTL_DAYS * DAY_MS) {
    clearAmbassadorReferrer(); // expiré ou illisible : oublié
    return null;
  }
  const name = typeof saved.name === "string" ? saved.name : undefined;
  return { code, name, at: String(saved.at), ...(saved.unverified ? { unverified: true } : {}) };
}

/**
 * Arrivée sur le site : si l'adresse porte `?amb=<MATRICULE>`, le code est gardé tout de suite, puis vérifié.
 * - ambassadeur actif → confirmé (avec son nom) ;
 * - refus certain (404 code inconnu, 400 code refusé, ambassadeur non actif) → effacé, l'ancien parrain rétabli ;
 * - serveur lent ou injoignable → gardé « non vérifié », revérifié au prochain chargement (même sans `?amb=`).
 * Code mal formé : rien ne change.
 */
export async function captureReferrerFromUrl(search: string): Promise<AmbassadorReferrer | null> {
  const fromUrl = normalizeReferrerCode(new URLSearchParams(search).get(AMBASSADOR_LINK_PARAM));
  const known = readAmbassadorReferrer();
  if (!fromUrl) return known?.unverified ? verifyReferrer(known.code, null, known.at) : known;
  if (known?.code === fromUrl && !known.unverified && known.name) return known;
  const previous = known && known.code !== fromUrl && !known.unverified ? known : null;
  rememberUnverified(fromUrl);
  return verifyReferrer(fromUrl, previous);
}

/** Vérifie un code gardé : confirmé, effacé (refus certain, ancien parrain rétabli) ou gardé tel quel (panne). */
async function verifyReferrer(
  code: string,
  previous: AmbassadorReferrer | null,
  at?: string,
): Promise<AmbassadorReferrer | null> {
  const res = await mapped(
    request("GET", `/api/ambassadors/verify/${encodeURIComponent(code)}`),
    shape({ ambassador: f.obj(toAmbassadorPublicCard) }),
  );
  const card = res.ok ? res.data?.ambassador : undefined;
  if (card?.active) {
    rememberAmbassadorReferrer(card.matricule || code, card.fullName, at);
    return readAmbassadorReferrer();
  }
  if (res.status === 404 || res.status === 400 || (res.ok && card)) {
    if (previous) rememberAmbassadorReferrer(previous.code, previous.name, previous.at);
    else clearAmbassadorReferrer();
    return readAmbassadorReferrer();
  }
  return readAmbassadorReferrer(); // serveur lent, injoignable ou en erreur : le code reste gardé
}
