/**
 * Test global de conformité frontend ↔ backend : appelle CHAQUE route du contrat (scripts/conformite/contrat-v1.json,
 * copie de api/contracts/v1/contrat.json) avec le bon rôle et valide chaque réponse (statut, champs, types, champs
 * non déclarés, messages d'erreur exacts).
 *   npm run test:conformite                                  → faux serveur (mode démo)
 *   API_URL=http://127.0.0.1:8080 npm run test:conformite    → vrai backend (lectures seulement)
 * Routes de lecture : appelées telles quelles ; un paramètre de chemin reçoit un identifiant inconnu (404 attendu,
 * message du contrat). Routes d'écriture (faux serveur seulement) : corps vide → erreurs de validation du contrat.
 * Les règles métier détaillées sont dans `npm run test:api` (même validation de chaque réponse).
 */
import { preparer } from "./conformite/environnement.mjs";
import { surveiller } from "./conformite/harnais.mjs";

const { mode, apiUrl, jiti, transport, call, viderCookies } = await preparer();
const conformite = surveiller(transport, { uuidStrict: mode === "http" });
const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");

/** Comptes de démonstration (base de test du backend : mêmes téléphones et PIN). */
const COMPTES = {
  CLIENT: ["771000001", "1111"],
  PROFESSIONAL: ["771000002", "2222"],
  VENDEUR: ["771000003", "3333"],
  FORMATEUR: ["771000005", "5555"],
  AMBASSADOR: ["771000007", "7777"],
  ADMIN: ["771000009", "9999"],
};
/** Route « user » : rôle le plus probable d'après le chemin (sinon CLIENT). */
const ROLE_DU_CHEMIN = [
  [/\/(vendor|vendeur)/, "VENDEUR"],
  [/\/(pro|prestataire)(\/|$)/, "PROFESSIONAL"],
  [/\/(trainer|formateur)/, "FORMATEUR"],
  [/\/ambassad/, "AMBASSADOR"],
  [/\/admin\//, "ADMIN"],
];
const roleDe = (r) => {
  if (r.acces === "public") return null;
  if (Array.isArray(r.acces)) return r.acces[0];
  const p = r.chemins.join(" ");
  return ROLE_DU_CHEMIN.find(([m]) => m.test(p))?.[1] ?? "CLIENT";
};
const INCONNU = mode === "http" ? "00000000-0000-0000-0000-000000000000" : "inexistant-0000";
const concret = (p) => p.replace(/:[A-Za-z_]+|\{[A-Za-z_]+\}/g, INCONNU);
/**
 * Chemins appelés : faux serveur → celui qu'utilise le frontend (le premier : chemin actuel, sinon v1) ;
 * vrai backend → tous (il doit servir le chemin actuel ET son alias /api/v1).
 */
const chemins = (r) => (mode === "http" ? r.chemins : r.chemins.slice(0, 1));
/** Routes qui ferment la session ou changent d'identité : appelées en dernier. */
const EN_DERNIER = /logout|view-as|switch|delete|suppression|reset/i;

let roleCourant;
async function seConnecter(role) {
  viderCookies();
  roleCourant = role;
  if (!role) return;
  const r = await authApi.verifyPin(...COMPTES[role]);
  if (!r.ok) throw new Error(`connexion ${role} : ${r.error}`);
}

const lectures = conformite.contrat.routes.filter((r) => r.methode === "GET");
const ecritures = conformite.contrat.routes.filter((r) => r.methode !== "GET");
const parRole = new Map();
for (const r of lectures) parRole.set(roleDe(r), [...(parRole.get(roleDe(r)) ?? []), r]);

console.log(`Conformité ${mode === "http" ? `du backend ${apiUrl}` : "du faux serveur"} : ${lectures.length} lectures`);
let appels = 0;
for (const [role, routes] of parRole) {
  await seConnecter(role);
  for (const r of routes) {
    for (const chemin of chemins(r)) {
      await call("GET", concret(chemin));
      appels++;
    }
  }
}

if (mode === "mock") {
  console.log(`${ecritures.length} écritures (corps vide, identifiants inconnus)`);
  const ordre = [...ecritures].sort((a, b) => EN_DERNIER.test(a.id) - EN_DERNIER.test(b.id));
  for (const r of ordre) {
    const role = roleDe(r);
    if (role !== roleCourant || EN_DERNIER.test(r.id)) await seConnecter(role);
    for (const chemin of chemins(r)) {
      await call(r.methode, concret(chemin), {});
      appels++;
    }
  }
} else console.log("(écritures non appelées sur le vrai backend : lancez `npm run test:api` sur une base de test)");

console.log(`${appels} appels`);
const ecarts = conformite.rapport();
process.exit(ecarts ? 1 : 0);
