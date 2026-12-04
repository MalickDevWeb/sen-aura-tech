/**
 * Environnement des tests d'API, sans navigateur.
 * - Par défaut : faux serveur (mode démo), cookies simulés dans son pot.
 * - `API_URL=http://127.0.0.1:8080` : vrai backend. Le transport HTTP du site est utilisé tel quel ; ce fichier
 *   joue le rôle du navigateur : il garde les cookies httpOnly reçus (Set-Cookie), les renvoie, et pose l'en-tête
 *   `Origin` (protection CSRF du serveur, `ORIGIN` sinon http://localhost:3000).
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

/**
 * Prépare l'environnement et rend { mode, jiti, transport, call, viderCookies }.
 * `call(method, path, body)` passe par le transport (faux serveur ou vrai backend).
 */
export async function preparer() {
  globalThis.window = globalThis;
  globalThis.localStorage = memoire();
  globalThis.sessionStorage = memoire();
  const apiUrl = process.env.API_URL?.replace(/\/+$/, "");
  if (apiUrl) {
    process.env.NEXT_PUBLIC_API_MODE = "http";
    process.env.NEXT_PUBLIC_API_URL = apiUrl;
    installerNavigateurHttp(process.env.ORIGIN || "http://localhost:3000");
  }
  const SRC = fileURLToPath(new URL("../../src/", import.meta.url));
  const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });
  let transport;
  let viderCookies;
  if (apiUrl) {
    transport = (await jiti.import("@/services/api/transport/http.ts")).httpTransport;
    viderCookies = () => pot.clear();
  } else {
    transport = (await jiti.import("@/services/api/transport/mock/index.ts")).mockTransport;
    viderCookies = (await jiti.import("@/services/api/transport/mock/cookie-jar.ts")).clearCookieJar;
  }
  const call = (method, path, body) => transport.request({ method, path, body });
  return { mode: apiUrl ? "http" : "mock", apiUrl, jiti, transport, call, viderCookies };
}
