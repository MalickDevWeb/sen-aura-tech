/**
 * Jeton de session conservé uniquement en mémoire (jamais dans le stockage du navigateur).
 * Après un rechargement, il est rendu par `GET /api/auth/session` (cookie httpOnly en mode http,
 * « cookie » simulé en mode démo).
 */
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

/** Lit la charge utile d'un jeton au format JWT (sans vérifier la signature : affichage uniquement). */
export function decodeTokenPayload<T = Record<string, unknown>>(token: string | null): T | null {
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json))) as T;
  } catch {
    return null;
  }
}
