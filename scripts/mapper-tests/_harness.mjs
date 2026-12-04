/**
 * Outils communs aux tests de mappeurs (un fichier par domaine dans ce dossier, lancés par scripts/test-mappers.mjs).
 * - check(cond, libellé, détail) / same(a, b)
 * - call(method, path, body), login(phone, pin) : faux serveur en mémoire
 * - keeps(raw, mapped, libellé) : aucune valeur du contrat présente dans la réponse brute n'est perdue au mappage
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

export const SRC = fileURLToPath(new URL("../../src/", import.meta.url));
export const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

export const state = { failed: 0 };
export const check = (cond, label, detail = "") => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}${!cond && detail ? ` → ${detail}` : ""}`);
  if (!cond) state.failed++;
};
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const mem = () => {
  const s = new Map();
  return {
    getItem: (k) => (s.has(k) ? s.get(k) : null),
    setItem: (k, v) => s.set(k, String(v)),
    removeItem: (k) => s.delete(k),
    clear: () => s.clear(),
    key: (i) => [...s.keys()][i] ?? null,
    get length() {
      return s.size;
    },
  };
};
globalThis.window = globalThis;
globalThis.localStorage = mem();
globalThis.sessionStorage = mem();
const { mockTransport } = await jiti.import("@/services/api/transport/mock/index.ts");
// Session « httpOnly pur » : le faux serveur garde ses cookies dans son pot (aucun jeton côté test).
const { clearCookieJar } = await jiti.import("@/services/api/transport/mock/cookie-jar.ts");

export const call = (method, path, body) => mockTransport.request({ method, path, body });
export async function login(phone, pin) {
  clearCookieJar();
  const r = await call("POST", "/api/auth/verify-pin", { phone, pin });
  if (!r.ok) throw new Error(`connexion ${phone} : ${r.error}`);
}
export const logout = () => clearCookieJar();

/** Toutes les clés du contrat présentes dans la réponse brute gardent leur valeur après mappage. */
export function keeps(raw, mappedValue, label) {
  const lost = [];
  (function walk(a, b, p) {
    if (Array.isArray(a)) return a.forEach((x, i) => walk(x, b?.[i], `${p}[${i}]`));
    if (!a || typeof a !== "object") return;
    for (const k of Object.keys(b || {})) {
      if (!(k in a) || a[k] === null) continue;
      if (typeof a[k] === "object") walk(a[k], b[k], `${p}.${k}`);
      else if (a[k] !== b[k]) lost.push(`${p}.${k}: ${JSON.stringify(a[k])} → ${JSON.stringify(b[k])}`);
    }
  })(raw, mappedValue, "");
  check(lost.length === 0, label, lost.slice(0, 3).join(" ; "));
}
