/**
 * Jetons de session simulés, au format JWT (en-tête.charge.signature) pour que le code
 * qui lit la charge utile fonctionne pareil dans les deux modes. La « signature » est factice :
 * le faux serveur ne fait confiance qu'aux jetons qu'il retrouve valides (exp, utilisateur existant).
 *
 * Le « cookie » de session (httpOnly côté vrai serveur) est simulé par une entrée du localStorage
 * que seul le faux serveur lit et écrit : la session survit au rechargement, comme en production.
 */
import type { ProfileType, UserRole } from "../../contract/types";
import { db, type MockUser } from "./db";

export interface MockSessionClaims {
  sub: string;
  role: UserRole;
  activeProfile: ProfileType;
  phone: string;
  /** Jeton « Voir comme » : lecture seule. */
  readOnly?: boolean;
  /** Id de l'admin qui consulte l'espace (« Voir comme »). */
  impersonatedBy?: string;
  /** Expiration (secondes depuis l'époque Unix). */
  exp: number;
  iat: number;
}

export const SESSION_TTL_S = 7 * 24 * 3600;
export const VIEW_AS_TTL_S = 15 * 60;
const COOKIE_KEY = "sat_mock_session_cookie_v1";

function b64url(json: string): string {
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64url(part: string): string {
  return decodeURIComponent(escape(atob(part.replace(/-/g, "+").replace(/_/g, "/"))));
}

export function signMockToken(claims: Omit<MockSessionClaims, "iat" | "exp">, ttlSeconds = SESSION_TTL_S): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: MockSessionClaims = { ...claims, iat: now, exp: now + ttlSeconds };
  return `${b64url(JSON.stringify({ alg: "none", typ: "JWT", mock: true }))}.${b64url(JSON.stringify(payload))}.mock`;
}

/** Jeton valide → revendications ; sinon null (format, expiration, compte supprimé ou suspendu). */
export function verifyMockToken(token: string | null | undefined): MockSessionClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[2] !== "mock") return null;
  try {
    const claims = JSON.parse(fromB64url(parts[1])) as MockSessionClaims;
    if (!claims?.sub || typeof claims.exp !== "number") return null;
    if (claims.exp * 1000 < Date.now()) return null;
    const user = db().users.find((u) => u.id === claims.sub);
    if (!user || user.status !== "ACTIVE") return null;
    return claims;
  } catch {
    return null;
  }
}

export function tokenForUser(user: MockUser, activeProfile?: ProfileType): string {
  return signMockToken({
    sub: user.id,
    role: (activeProfile as UserRole) || user.role,
    activeProfile: activeProfile || (user.role as ProfileType),
    phone: user.phone,
  });
}

/* ---------------- « Cookie » de session simulé ---------------- */

export function readSessionCookie(): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(COOKIE_KEY) : null;
  } catch {
    return null;
  }
}

export function writeSessionCookie(token: string | null): void {
  try {
    if (typeof window === "undefined") return;
    if (token) window.localStorage.setItem(COOKIE_KEY, token);
    else window.localStorage.removeItem(COOKIE_KEY);
  } catch {
    // stockage indisponible (navigation privée stricte) : la session reste en mémoire
  }
}
