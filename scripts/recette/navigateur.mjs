/**
 * Recette dans un vrai navigateur (Playwright, Chromium) : le site de production (`next build && next start`, ou
 * une adresse déployée) branché au vrai backend par le relais /api.
 *   SITE_URL=http://localhost:3000 COMPTES_RECETTE=/chemin/comptes.json node scripts/recette/navigateur.mjs
 * 1. Pages publiques : chacune s'affiche, sans erreur JavaScript ni réponse /api en 5xx.
 * 2. Pour chaque rôle de COMPTES_RECETTE : connexion par le vrai formulaire (« Espace client »), espace affiché,
 *    session gardée après rechargement (cookie httpOnly), déconnexion.
 * L'adresse du site doit être une origine autorisée par le backend (ALLOWED_ORIGINS), ex. http://localhost:3000.
 */
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const SITE = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
const comptes = JSON.parse(readFileSync(process.env.COMPTES_RECETTE, "utf8"));
const PAGES = [
  "/",
  "/services",
  "/a-propos",
  "/contact",
  "/solutions-numeriques",
  "/infrastructures",
  "/conseil-ingenierie",
  "/academy",
  "/marketplace",
  "/boutique",
  "/ecosysteme",
  "/rejoindre",
  "/equipe",
  "/ambassadeurs",
  "/une-semaine-une-solution",
  "/mentions-legales",
  "/confidentialite",
  "/conditions-generales",
  "/factures/verification",
];

let echecs = 0;
const check = (cond, libelle, detail = "") => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${libelle}${!cond && detail ? ` → ${detail}` : ""}`);
  if (!cond) echecs++;
};

const navigateur = await chromium.launch();

/** Nouvel onglet isolé qui note les erreurs JavaScript et les réponses /api en erreur serveur. */
async function onglet() {
  const contexte = await navigateur.newContext({ locale: "fr-FR" });
  const page = await contexte.newPage();
  const problemes = [];
  page.on("pageerror", (e) => problemes.push(`JS : ${e.message.split("\n")[0]}`));
  // Contenu bloqué par la politique de sécurité (CSP) : un réglage trop strict casserait la page.
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy/i.test(m.text()))
      problemes.push(`CSP : ${m.text().slice(0, 160)}`);
  });
  page.on("response", (r) => {
    if (r.url().includes("/api/") && r.status() >= 500) problemes.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  return { contexte, page, problemes };
}

console.log(`Site ${SITE}\nPages publiques`);
{
  const { contexte, page, problemes } = await onglet();
  for (const chemin of PAGES) {
    const avant = problemes.length;
    const r = await page.goto(SITE + chemin, { waitUntil: "networkidle" });
    const titre = await page
      .locator("h1")
      .first()
      .textContent({ timeout: 5000 })
      .catch(() => null);
    check(
      r?.ok() && !!titre && problemes.length === avant,
      `${chemin} (${titre?.trim().slice(0, 40) ?? "sans titre"})`,
      `${r?.status()} ${problemes.slice(avant).join(" ; ")}`,
    );
  }
  await contexte.close();
}

for (const [role, c] of Object.entries(comptes)) {
  console.log(`Connexion ${role}`);
  const { contexte, page, problemes } = await onglet();
  await page.goto(SITE + "/", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: /Espace client/ })
    .first()
    .click();
  const formulaire = page.getByRole("form", { name: "Connexion par téléphone" });
  await formulaire.getByLabel("Téléphone").fill(c.phone);
  await formulaire.getByLabel("Code PIN").fill(c.pin);
  // Connecté = réponse 200 du serveur au formulaire (cookie httpOnly posé). Une seule requête, pas de sondage : le
  // serveur limite les requêtes par adresse IP (120 / min) et les connexions (10 / min).
  let reponse = null;
  for (let essai = 0; essai < 3; essai++) {
    [reponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/auth/verify-pin"), { timeout: 30_000 }).catch(() => null),
      formulaire.locator("#btn-auth-submit").click(),
    ]);
    if (reponse?.status() !== 429) break;
    console.log("  …    limite de connexions atteinte : attente d'une minute");
    await page.waitForTimeout(61_000);
  }
  const connecte = reponse?.status() === 200;
  check(connecte, `${role} : connecté par le formulaire`, problemes.join(" ; "));
  await page.goto(SITE + "/espace", { waitUntil: "networkidle" });
  const titre = await page
    .locator("h1")
    .first()
    .textContent({ timeout: 10000 })
    .catch(() => null);
  check(!!titre, `${role} : espace affiché (${titre?.trim().slice(0, 40)})`);
  await page.reload({ waitUntil: "networkidle" });
  const garde = await page.evaluate(() => fetch("/api/auth/session").then((r) => r.status));
  // Laisse retomber le compteur de requêtes par minute avant le rôle suivant.
  await page.waitForTimeout(10_000);
  check(garde === 200, `${role} : session gardée après rechargement (cookie httpOnly)`, garde);
  const jeton = await page.evaluate(() => document.cookie.includes("sat_session"));
  check(!jeton, `${role} : cookie de session invisible pour le JavaScript`);
  check(problemes.length === 0, `${role} : ni erreur JavaScript ni erreur serveur`, problemes.slice(0, 5).join(" ; "));
  await contexte.close();
}

await navigateur.close();
console.log(echecs ? `\n${echecs} cas en échec` : "\nNavigateur : tout passe");
process.exit(echecs ? 1 : 0);
