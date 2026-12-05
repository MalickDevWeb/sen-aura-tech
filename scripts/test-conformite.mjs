/**
 * Test global de conformité frontend ↔ backend : appelle CHAQUE route de lecture du contrat
 * (scripts/conformite/contrat-v1.json, copie de api/contracts/v1/contrat.json) avec le bon rôle, sur le vrai backend,
 * et valide chaque réponse (statut, champs, types, champs non déclarés, messages d'erreur exacts).
 *   COMPTES_RECETTE=/chemin/comptes.json npm run test:conformite        (API_URL : par défaut Render)
 * `COMPTES_RECETTE` : un compte par rôle ({ "CLIENT": { "phone", "pin" }, …, "ADMIN": … }), PIN jamais publiés.
 * Un paramètre de chemin reçoit un identifiant inconnu (404 attendu, message du contrat). Les écritures sont
 * couvertes par les parcours de `npm run test:recette` (même validation de chaque réponse).
 */
import { readFileSync } from "node:fs";
import { preparer } from "./conformite/environnement.mjs";
import { surveiller } from "./conformite/harnais.mjs";

if (!process.env.COMPTES_RECETTE) {
  console.error("COMPTES_RECETTE est obligatoire (un compte par rôle sur le backend visé).");
  process.exit(2);
}
const { apiUrl, jiti, transport, call, viderCookies } = await preparer();
const conformite = surveiller(transport, { uuidStrict: true });
const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
const COMPTES = JSON.parse(readFileSync(process.env.COMPTES_RECETTE, "utf8"));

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
const INCONNU = "00000000-0000-0000-0000-000000000000";
const concret = (p) => p.replace(/:[A-Za-z_]+|\{[A-Za-z_]+\}/g, INCONNU);

async function seConnecter(role) {
  viderCookies();
  if (!role) return;
  const c = COMPTES[role];
  if (!c) throw new Error(`COMPTES_RECETTE : aucun compte ${role}`);
  const r = await authApi.verifyPin(c.phone, c.pin);
  if (!r.ok) throw new Error(`connexion ${role} : ${r.error}`);
}

const lectures = conformite.contrat.routes.filter((r) => r.methode === "GET");
const parRole = new Map();
for (const r of lectures) parRole.set(roleDe(r), [...(parRole.get(roleDe(r)) ?? []), r]);

console.log(`Conformité du backend ${apiUrl} : ${lectures.length} lectures`);
let appels = 0;
for (const [role, routes] of parRole) {
  await seConnecter(role);
  // Le backend doit servir le chemin actuel ET son alias /api/v1.
  for (const r of routes) {
    for (const chemin of r.chemins) {
      await call("GET", concret(chemin));
      appels++;
    }
  }
}

console.log(`${appels} appels`);
const ecarts = conformite.rapport();
process.exit(ecarts ? 1 : 0);
