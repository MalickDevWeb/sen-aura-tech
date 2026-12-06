/**
 * En-tête `Idempotency-Key` : protège contre le double paiement et la double commande.
 *
 * Sur les routes qui créent une commande ou une réservation, lancent un paiement, demandent un retrait ou un
 * abonnement, le transport
 * ajoute automatiquement une clé. Deux envois IDENTIQUES (même route, même corps, même session) dans un délai de
 * 10 minutes reçoivent la MÊME clé : un double clic, un renvoi après coupure réseau ou un onglet rafraîchi ne
 * créent donc qu'une seule opération côté serveur (il renvoie la réponse de la première). Les clés sont gardées dans
 * le stockage de l'onglet (sessionStorage) : elles survivent à un rechargement de la page. Seule une empreinte du
 * corps y est écrite (jamais le nom, le téléphone ou l'adresse en clair).
 * Après un refus (4xx : stock épuisé, solde insuffisant…), la clé est oubliée : le prochain essai en reçoit une neuve.
 * Sauf 409 (« déjà en cours de traitement ») et 429 (trop de demandes) : la première opération peut encore aboutir,
 * une clé neuve en créerait une seconde.
 * Un appel peut aussi fournir sa propre clé (`options.idempotencyKey`).
 */
import { appStorage } from "@/shared/storage";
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
  // Réservation d'un pro (avec ou sans compte) : un nouvel essai après un délai dépassé ne crée pas un doublon
  { method: "POST", path: "/api/marketplace/book" },
  { method: "POST", path: "/api/v1/prestations/reservations" },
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

/** Stockage de l'onglet : empreinte (hachée) → clé et date d'expiration. */
const STORAGE_KEY = "sat_cles_idempotence";
type KnownKeys = Record<string, { key: string; expires: number }>;

const readKeys = (): KnownKeys => appStorage.session.getJSON<KnownKeys>(STORAGE_KEY, {});
const writeKeys = (keys: KnownKeys): void =>
  Object.keys(keys).length ? appStorage.session.setJSON(STORAGE_KEY, keys) : appStorage.session.remove(STORAGE_KEY);

/** Empreinte courte (cyrb53, 53 bits) : rien de lisible du corps n'est gardé. */
function digest(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Clé d'un envoi : réutilisée pour un envoi identique récent (même après rechargement de l'onglet), sinon créée. */
export function idempotencyKeyFor(method: HttpMethod, path: string, body: unknown, session: string): string {
  const now = Date.now();
  const keys = readKeys();
  for (const [fp, entry] of Object.entries(keys)) if (!(entry?.expires > now)) delete keys[fp];
  const fingerprint = digest(requestFingerprint(method, path, body, session));
  const known = keys[fingerprint];
  if (known?.key) {
    writeKeys(keys);
    return known.key;
  }
  const key = newIdempotencyKey();
  keys[fingerprint] = { key, expires: now + REUSE_MS };
  writeKeys(keys);
  return key;
}

/** Refus après lequel un nouvel essai est une nouvelle opération (pas 409 « déjà en cours », ni 429). */
export function shouldForgetKey(status: number): boolean {
  return status >= 400 && status < 500 && status !== 409 && status !== 429;
}

/** Oublie la clé d'un envoi refusé, pour qu'un nouvel essai soit traité comme une nouvelle opération. */
export function forgetIdempotencyKey(method: HttpMethod, path: string, body: unknown, session: string): void {
  const keys = readKeys();
  delete keys[digest(requestFingerprint(method, path, body, session))];
  writeKeys(keys);
}

/** Oublie les clés mémorisées (tests, déconnexion). */
export function resetIdempotencyKeys(): void {
  appStorage.session.remove(STORAGE_KEY);
}
