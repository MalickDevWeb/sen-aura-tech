/**
 * Parrainage par lien d'ambassadeur (`?amb=<MATRICULE>`, QR code) : mémorisé 30 jours via @/shared/storage, puis joint
 * en `referrerCode` à l'inscription, au passage de commande et aux demandes de devis.
 * Seul un ambassadeur ACTIF vérifié (GET /api/ambassadors/verify/:code) est mémorisé ; un code invalide est ignoré
 * sans rien bloquer.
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
export function rememberAmbassadorReferrer(code: string, name?: string): void {
  const value: AmbassadorReferrer = { code, name: name || undefined, at: new Date().toISOString() };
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
  return { code, name: typeof saved.name === "string" ? saved.name : undefined, at: String(saved.at) };
}

/**
 * Arrivée sur le site : si l'adresse porte `?amb=<MATRICULE>`, vérifie l'ambassadeur et le mémorise s'il est actif.
 * Code mal formé, inconnu ou suspendu : rien n'est mémorisé (le parrain précédent éventuel est conservé).
 */
export async function captureReferrerFromUrl(search: string): Promise<AmbassadorReferrer | null> {
  const code = normalizeReferrerCode(new URLSearchParams(search).get(AMBASSADOR_LINK_PARAM));
  if (!code) return null;
  const known = readAmbassadorReferrer();
  if (known?.code === code && known.name) return known;
  const res = await mapped(
    request("GET", `/api/ambassadors/verify/${encodeURIComponent(code)}`),
    shape({ ambassador: f.obj(toAmbassadorPublicCard) }),
  );
  const card = res.ok ? res.data?.ambassador : undefined;
  if (!card?.active) return null;
  rememberAmbassadorReferrer(card.matricule || code, card.fullName);
  return readAmbassadorReferrer();
}
