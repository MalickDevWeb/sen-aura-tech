/**
 * Sessions du faux serveur, portées par les cookies httpOnly simulés (./cookie-jar.ts) : aucun jeton n'est rendu
 * au navigateur. Mêmes règles que le vrai serveur :
 * - l'appelant est identifié par `sat_consultation` s'il est valable (consultation « Voir comme »), sinon par
 *   `sat_session` ;
 * - une session n'est valable que si le compte existe, est actif, n'est pas supprimé (anonymisé) et si sa
 *   `sessionVersion` est celle du compte : changer le PIN, le réinitialiser, suspendre, supprimer ou changer le rôle
 *   d'un compte incrémente cette version (`revokeSessions`), ce qui ferme toutes ses sessions ouvertes ;
 * - une consultation s'arrête aussi si l'administrateur qui consulte n'est plus un ADMIN actif ou si ses propres
 *   sessions ont été révoquées (`adminSessionVersion`) ;
 * - une nouvelle connexion (`openSession`) efface toute consultation en cours.
 */
import type { ProfileType, UserRole } from "../../contract/types";
import { clearCookie, readCookie, setCookie, type MockCookieName } from "./cookie-jar";
import { db, type MockUser } from "./db";

export interface MockSessionClaims {
  sub: string;
  role: UserRole;
  activeProfile: ProfileType;
  phone: string;
  /** Version de session du compte au moment de l'ouverture (révocation). */
  sessionVersion: number;
  /** Consultation « Voir comme » : lecture seule. */
  readOnly?: boolean;
  /** Id de l'admin qui consulte l'espace (« Voir comme »). */
  impersonatedBy?: string;
  /** Consultation : version de session de l'admin à l'ouverture (révoquer l'admin ferme la consultation). */
  adminSessionVersion?: number;
  /** Expiration (secondes depuis l'époque Unix). */
  exp: number;
  iat: number;
}

export const SESSION_COOKIE: MockCookieName = "sat_session";
export const CONSULTATION_COOKIE: MockCookieName = "sat_consultation";
export const SESSION_TTL_S = 7 * 24 * 3600;
export const VIEW_AS_TTL_S = 15 * 60;

/** Session ouverte, avec le cookie qui la porte. */
export interface MockOpenSession {
  claims: MockSessionClaims;
  cookie: MockCookieName;
}

type NewClaims = Omit<MockSessionClaims, "iat" | "exp" | "sessionVersion">;

function issue(name: MockCookieName, user: MockUser, claims: NewClaims, ttlSeconds: number): MockSessionClaims {
  const now = Math.floor(Date.now() / 1000);
  const full: MockSessionClaims = {
    ...claims,
    sessionVersion: user.sessionVersion ?? 0,
    iat: now,
    exp: now + ttlSeconds,
  };
  setCookie(name, JSON.stringify(full), ttlSeconds);
  return full;
}

/** Contenu d'un cookie → revendications si la session est toujours valable ; sinon null. */
function verify(value: string | null): MockSessionClaims | null {
  if (!value) return null;
  try {
    const claims = JSON.parse(value) as MockSessionClaims;
    if (!claims?.sub || typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) return null;
    const user = db().users.find((u) => u.id === claims.sub);
    if (!user || user.status !== "ACTIVE" || user.anonymizedAt) return null;
    if ((claims.sessionVersion ?? 0) !== (user.sessionVersion ?? 0)) return null;
    if (claims.impersonatedBy) {
      const admin = db().users.find((u) => u.id === claims.impersonatedBy);
      if (!admin || admin.role !== "ADMIN" || admin.status !== "ACTIVE" || admin.anonymizedAt) return null;
      if ((claims.adminSessionVersion ?? 0) !== (admin.sessionVersion ?? 0)) return null;
    }
    return claims;
  } catch {
    return null;
  }
}

/**
 * Session de l'appelant : consultation valable d'abord, sinon session du compte. Un cookie présent mais
 * révoqué est effacé (le vrai serveur répond avec `Set-Cookie: …; Max-Age=0`).
 */
export function currentSession(): MockOpenSession | null {
  for (const cookie of [CONSULTATION_COOKIE, SESSION_COOKIE]) {
    const value = readCookie(cookie);
    const claims = verify(value);
    if (claims) return { claims, cookie };
    if (value) clearCookie(cookie);
  }
  return null;
}

/** Connexion, inscription, bascule de profil, réémission après changement de PIN : pose `sat_session`. */
export function openSession(user: MockUser, activeProfile?: ProfileType): MockSessionClaims {
  clearCookie(CONSULTATION_COOKIE);
  return issue(
    SESSION_COOKIE,
    user,
    {
      sub: user.id,
      role: (activeProfile as UserRole) || user.role,
      activeProfile: activeProfile || (user.role as ProfileType),
      phone: user.phone,
    },
    SESSION_TTL_S,
  );
}

/** « Voir comme » : pose `sat_consultation` (15 min, lecture seule) ; `sat_session` de l'admin reste intact. */
export function openConsultation(admin: MockUser, target: MockUser): MockSessionClaims {
  return issue(
    CONSULTATION_COOKIE,
    target,
    {
      sub: target.id,
      role: target.role,
      activeProfile: target.role,
      phone: target.phone,
      readOnly: true,
      impersonatedBy: admin.id,
      adminSessionVersion: admin.sessionVersion ?? 0,
    },
    VIEW_AS_TTL_S,
  );
}

/** Fin de consultation : efface `sat_consultation` seulement. */
export function closeConsultation(): void {
  clearCookie(CONSULTATION_COOKIE);
}

/** Déconnexion : efface les deux cookies. */
export function closeAllSessions(): void {
  clearCookie(CONSULTATION_COOKIE);
  clearCookie(SESSION_COOKIE);
}

/** Révoque toutes les sessions ouvertes du compte (sur tous les appareils). */
export function revokeSessions(user: MockUser): void {
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
}
