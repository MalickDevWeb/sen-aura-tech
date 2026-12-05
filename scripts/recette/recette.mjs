/**
 * Recette réelle : parcours complets joués contre le VRAI backend, sur une base sans données de démonstration.
 *   COMPTES_RECETTE=/chemin/comptes.json npm run test:recette [-- nom…]   (API_URL : par défaut Render)
 * Chaque parcours (scripts/recette/parcours/*.mjs, ordre alphabétique) crée lui-même ses données (noms « Recette … »)
 * et ses comptes (`nouveauCompte`, par la route admin réelle). Toute réponse est validée contre le contrat.
 * `COMPTES_RECETTE` : comptes créés pour la recette (PIN aléatoires, jamais publiés) ; ADMIN obligatoire.
 * Règles pour un parcours : ne jamais changer le PIN des comptes partagés, au plus 2 PIN faux volontaires
 * (le pare-feu surveille l'adresse IP), ne jamais toucher aux données qui ne commencent pas par « Recette ».
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { randomInt } from "node:crypto";
import { preparer } from "../conformite/environnement.mjs";
import { surveiller } from "../conformite/harnais.mjs";

if (!process.env.COMPTES_RECETTE) {
  console.error("COMPTES_RECETTE est obligatoire (comptes de recette du backend visé ; API_URL : Render par défaut).");
  process.exit(2);
}
const { jiti, transport, call, viderCookies } = await preparer();
const conformite = surveiller(transport, { uuidStrict: true });
const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
const { request } = await jiti.import("@/services/api/transport/index.ts");
const comptes = JSON.parse(readFileSync(process.env.COMPTES_RECETTE, "utf8"));

let echecs = 0;
const check = (cond, libelle, detail = "") => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${libelle}${!cond && detail !== "" ? ` → ${detail}` : ""}`);
  if (!cond) echecs++;
  return cond;
};

/** Ouvre une session (nouvel « appareil ») : rôle de COMPTES_RECETTE ou compte { phone, pin }. */
async function login(qui) {
  const c = typeof qui === "string" ? comptes[qui] : qui;
  if (!c) throw new Error(`compte de recette inconnu : ${qui}`);
  viderCookies();
  let r = await authApi.verifyPin(c.phone, c.pin);
  // Limite du serveur sur les connexions (par adresse IP et par minute) : on attend la fenêtre suivante.
  for (let essai = 0; r.status === 429 && essai < 3; essai++) {
    console.log("  …    limite de connexions atteinte : attente d'une minute");
    await new Promise((fin) => setTimeout(fin, 61_000));
    r = await authApi.verifyPin(c.phone, c.pin);
  }
  if (!r.ok) throw new Error(`connexion ${typeof qui === "string" ? qui : c.phone} : ${r.error}`);
  return r.data;
}
const deconnecter = () => viderCookies();

/** Numéro de test (préfixe 70, 9 chiffres). */
const telephone = () => `70${String(randomInt(0, 10_000_000)).padStart(7, "0")}`;

/** Délai laissé aux vues de lecture après une écriture qui les alimente (création de compte). */
const DELAI_LECTURE_MS = 2500;

/** Nouveau compte créé par l'admin de recette (route réelle) : { id, phone, pin, role }. Laisse la session admin. */
async function nouveauCompte(role, nom = `Recette ${role}`) {
  await login("ADMIN");
  const phone = telephone();
  const r = await call("POST", "/api/v1/identite/admin/comptes", { fullName: nom, phone, role });
  if (r.status !== 201) throw new Error(`création compte ${role} : ${r.status} ${r.error}`);
  // Les vues de lecture suivent l'écriture au tour de diffusion suivant (mode économie : ~1 s après l'écriture) :
  // un vrai utilisateur ne se sert pas de son compte dans la seconde ; la recette laisse ce délai.
  await new Promise((fin) => setTimeout(fin, DELAI_LECTURE_MS));
  return { id: r.data.user.id, phone, pin: r.data.initialPin, role };
}

/** État partagé entre parcours (identifiants créés par un parcours et réutilisés par un suivant). */
const etat = {};
const ctx = { call, request, login, deconnecter, nouveauCompte, telephone, check, jiti, comptes, etat };

const DOSSIER = fileURLToPath(new URL("./parcours/", import.meta.url));
const choisis = process.argv.slice(2);
const fichiers = readdirSync(DOSSIER)
  .filter((f) => f.endsWith(".mjs"))
  .filter((f) => !choisis.length || choisis.some((c) => f.includes(c)))
  .sort();
for (const f of fichiers) {
  console.log(`\n=== ${f.replace(/\.mjs$/, "")}`);
  try {
    await (await import(new URL(`./parcours/${f}`, import.meta.url).href)).default(ctx);
  } catch (e) {
    check(false, `parcours ${f} interrompu`, e?.stack ?? String(e));
  }
}

echecs += conformite.rapport();
console.log(echecs ? `\n${echecs} cas en échec` : "\nRecette réelle : tous les parcours passent");
process.exit(echecs ? 1 : 0);
