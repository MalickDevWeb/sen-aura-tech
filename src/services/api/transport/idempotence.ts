/**
 * En-tête `Idempotency-Key` : protège contre le double paiement et la double commande.
 *
 * Sur les routes qui créent une commande, lancent un paiement, demandent un retrait ou un abonnement, le transport
 * ajoute automatiquement une clé. Deux envois IDENTIQUES (même route, même corps, même session) dans un délai de
 * 10 minutes reçoivent la MÊME clé : un double clic, un renvoi après coupure réseau ou un onglet rafraîchi ne
 * créent donc qu'une seule opération côté serveur (il renvoie la réponse de la première).
 * Après un refus (4xx : stock épuisé, solde insuffisant…), la clé est oubliée : le prochain essai en reçoit une neuve.
 * Un appel peut aussi fournir sa propre clé (`options.idempotencyKey`).
 */
import type { HttpMethod } from "./types";

/** Délai pendant lequel un envoi identique réutilise la même clé. */
const REUSE_MS = 10 * 60 * 1000;

/**
 * Routes protégées : méthode + chemin exact (`*` = un segment quelconque, ex. un identifiant), ou préfixe terminé par
 * « / ». Ce sont les routes du backend qui lisent `Idempotency-Key` (création, paiement, retrait, annulation, décision
 * sur de l'argent) ; le traitement d'un retrait d'ambassadeur l'exige (400 sans clé).
 */
const IDEMPOTENT_ROUTES: { method: HttpMethod; path: string }[] = [
  { method: "POST", path: "/api/checkout/process" },
  { method: "POST", path: "/api/courses/enroll" },
  { method: "POST", path: "/api/profiles" },
  { method: "POST", path: "/api/quotes/submit" },
  { method: "POST", path: "/api/pro/payouts/request" },
  { method: "POST", path: "/api/trainer/payouts/request" },
  { method: "POST", path: "/api/ambassadors/payouts/request" },
  { method: "POST", path: "/api/ambassadors/payouts/*/process" },
  { method: "POST", path: "/api/admin/academy/payouts/*/process" },
  { method: "POST", path: "/api/partners/payouts/request" },
  { method: "POST", path: "/api/v1/commerce/commandes/*/annulation" },
  { method: "POST", path: "/api/v1/devis/admin/devis/*/annulation" },
  { method: "POST", path: "/api/v1/prestations/admin/missions/*/annulation" },
  { method: "POST", path: "/api/v1/prestations/admin/missions/*/interruption" },
  { method: "POST", path: "/api/v1/prestations/client/reservations/*/annulation" },
  { method: "POST", path: "/api/v1/paiements/" },
  { method: "POST", path: "/api/v1/abonnements/" },
];

/** Chemin réel ↔ modèle (`*` vaut un segment non vide). */
function samePath(pattern: string, path: string): boolean {
  const a = pattern.split("/");
  const b = path.split("/");
  return a.length === b.length && a.every((seg, i) => (seg === "*" ? b[i] !== "" : seg === b[i]));
}

/** Vrai si la route doit porter une clé d'idempotence. */
export function isIdempotentRoute(method: HttpMethod, path: string): boolean {
  const clean = path.split("?")[0];
  return IDEMPOTENT_ROUTES.some(
    (r) => r.method === method && (r.path.endsWith("/") ? clean.startsWith(r.path) : samePath(r.path, clean)),
  );
}

/** Nouvelle clé aléatoire (UUID v4 quand le navigateur le permet). */
export function newIdempotencyKey(): string {
  const c = typeof globalThis !== "undefined" ? (globalThis.crypto as Crypto | undefined) : undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/** JSON aux clés triées : deux corps égaux donnent la même empreinte, quel que soit l'ordre des champs. */
function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "";
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
}

/** Empreinte d'un envoi : route + corps + session (une autre personne obtient une autre clé). */
export function requestFingerprint(method: HttpMethod, path: string, body: unknown, session: string): string {
  return `${session}|${method} ${path.split("?")[0]}|${stableJson(body)}`;
}

const recent = new Map<string, { key: string; expires: number }>();

/** Clé d'un envoi : réutilisée pour un envoi identique récent, sinon créée. */
export function idempotencyKeyFor(method: HttpMethod, path: string, body: unknown, session: string): string {
  const now = Date.now();
  for (const [fp, entry] of recent) if (entry.expires <= now) recent.delete(fp);
  const fingerprint = requestFingerprint(method, path, body, session);
  const known = recent.get(fingerprint);
  if (known) return known.key;
  const key = newIdempotencyKey();
  recent.set(fingerprint, { key, expires: now + REUSE_MS });
  return key;
}

/** Oublie la clé d'un envoi refusé, pour qu'un nouvel essai soit traité comme une nouvelle opération. */
export function forgetIdempotencyKey(method: HttpMethod, path: string, body: unknown, session: string): void {
  recent.delete(requestFingerprint(method, path, body, session));
}

/** Oublie les clés mémorisées (tests, déconnexion). */
export function resetIdempotencyKeys(): void {
  recent.clear();
}
