/**
 * Pot à cookies du faux serveur : il joue le rôle des cookies httpOnly que pose le vrai serveur.
 *
 * Deux entrées, chacune avec sa date d'expiration (équivalent de `Max-Age`) :
 * - `sat_session` : session du compte (7 jours) ;
 * - `sat_consultation` : consultation « Voir comme » d'un administrateur (15 minutes).
 *
 * Comme un cookie httpOnly, ce pot n'est lu et écrit QUE par le faux serveur (session.ts, router.ts) : le code de
 * l'application ne l'importe jamais et ne reçoit aucun jeton. Il est gardé dans le stockage du navigateur sous une clé
 * propre au faux serveur pour que la session survive au rechargement, comme en production.
 */
export type MockCookieName = "sat_session" | "sat_consultation";

interface MockCookie {
  value: string;
  /** Fin de validité (millisecondes depuis l'époque Unix). */
  expiresAt: number;
}

type Jar = Partial<Record<MockCookieName, MockCookie>>;

const JAR_KEY = "sat_mock_cookie_jar_v2";
/** Ancien « cookie » simulé (jeton visible du navigateur) : effacé au premier chargement. */
const LEGACY_KEY = "sat_mock_session_cookie_v1";

let jar: Jar | null = null;

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function load(): Jar {
  if (jar) return jar;
  jar = {};
  const store = storage();
  try {
    store?.removeItem(LEGACY_KEY);
    const raw = store?.getItem(JAR_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") jar = parsed as Jar;
  } catch {
    // pot illisible : vide
  }
  return jar;
}

function save(): void {
  const store = storage();
  if (!store) return;
  try {
    if (jar && Object.keys(jar).length) store.setItem(JAR_KEY, JSON.stringify(jar));
    else store.removeItem(JAR_KEY);
  } catch {
    // stockage indisponible (navigation privée stricte) : le pot reste en mémoire
  }
}

/** Valeur d'un cookie encore valable (un cookie expiré est retiré, comme le ferait le navigateur). */
export function readCookie(name: MockCookieName): string | null {
  const current = load();
  const cookie = current[name];
  if (!cookie) return null;
  if (typeof cookie.expiresAt !== "number" || cookie.expiresAt <= Date.now() || typeof cookie.value !== "string") {
    delete current[name];
    save();
    return null;
  }
  return cookie.value;
}

/** Équivalent de `Set-Cookie: <name>=<value>; Max-Age=<maxAgeS>; HttpOnly`. */
export function setCookie(name: MockCookieName, value: string, maxAgeS: number): void {
  load()[name] = { value, expiresAt: Date.now() + maxAgeS * 1000 };
  save();
}

/** Équivalent de `Set-Cookie: <name>=; Max-Age=0`. */
export function clearCookie(name: MockCookieName): void {
  const current = load();
  if (!(name in current)) return;
  delete current[name];
  save();
}

/** Vide le pot (remise à zéro de la démo). */
export function clearCookieJar(): void {
  jar = {};
  save();
}

/**
 * Tests seulement : contenu brut du pot, pour simuler un AUTRE appareil (on garde le pot d'un appareil, on se
 * reconnecte ailleurs, puis on remet le premier pot avec `importCookieJar`).
 */
export function exportCookieJar(): string {
  return JSON.stringify(load());
}

export function importCookieJar(raw: string | null): void {
  try {
    jar = raw ? (JSON.parse(raw) as Jar) : {};
  } catch {
    jar = {};
  }
  save();
}
