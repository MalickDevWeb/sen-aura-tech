/**
 * Environnement des tests d'API, sans navigateur, contre le vrai backend (`API_URL`, par défaut Render).
 * Le transport HTTP du site est utilisé tel quel ; ce fichier joue le rôle du navigateur : il garde les cookies
 * httpOnly reçus (Set-Cookie), les renvoie, et pose l'en-tête `Origin` (protection CSRF du serveur, `ORIGIN` sinon
 * http://localhost:3000).
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const memoire = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
};

/** Pot de cookies du « navigateur » de test (mode http). */
const pot = new Map();

function installerNavigateurHttp(origine) {
  const fetchNatif = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const headers = new Headers(init.headers);
    const maintenant = Date.now();
    for (const [nom, c] of pot) if (c.expire && c.expire <= maintenant) pot.delete(nom);
    if (pot.size) headers.set("Cookie", [...pot].map(([n, c]) => `${n}=${c.valeur}`).join("; "));
    headers.set("Origin", origine);
    const reponse = await fetchNatif(input, { ...init, headers, credentials: undefined });
    for (const ligne of reponse.headers.getSetCookie?.() ?? []) {
      const [paire, ...attributs] = ligne.split(";").map((s) => s.trim());
      const [nom, ...v] = paire.split("=");
      const maxAge = attributs.find((a) => /^max-age=/i.test(a));
      const secondes = maxAge ? Number(maxAge.split("=")[1]) : null;
      if (secondes !== null && secondes <= 0) pot.delete(nom);
      else pot.set(nom, { valeur: v.join("="), expire: secondes ? maintenant + secondes * 1000 : null });
    }
    return reponse;
  };
}

/** Backend interrogé par défaut (variable API_URL pour en changer). */
export const API_PAR_DEFAUT = "https://api-sat-rust.onrender.com";

/**
 * Prépare l'environnement et rend { apiUrl, jiti, transport, call, viderCookies }.
 * `call(method, path, body)` passe par le transport HTTP, vers le vrai backend.
 */
export async function preparer() {
  globalThis.window = globalThis;
  globalThis.localStorage = memoire();
  globalThis.sessionStorage = memoire();
  const apiUrl = (process.env.API_URL || API_PAR_DEFAUT).replace(/\/+$/, "");
  process.env.NEXT_PUBLIC_API_URL = apiUrl;
  installerNavigateurHttp(process.env.ORIGIN || "http://localhost:3000");
  const SRC = fileURLToPath(new URL("../../src/", import.meta.url));
  const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });
  const transport = (await jiti.import("@/services/api/transport/http.ts")).httpTransport;
  const viderCookies = () => pot.clear();
  const call = (method, path, body) => transport.request({ method, path, body });
  return { apiUrl, jiti, transport, call, viderCookies };
}
