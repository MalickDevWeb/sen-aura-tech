/**
 * Génère API_CONTRACT.md à partir de src/services/api/contract/endpoints.ts
 * et des comptes TEST du mode démo.  Usage : `npm run contract` (lancé via scripts/contract.mjs + jiti).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENDPOINTS, type EndpointSpec } from "../src/services/api/contract/endpoints.ts";
import { TEST_ACCOUNTS } from "../src/services/api/transport/mock/test-accounts.ts";
import { CONTEXTS, contextOfPath, type BoundedContext } from "../src/services/api/contexts.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const auth = (a: EndpointSpec["auth"]) => (a === "public" ? "public" : a === "user" ? "connecté" : a.join(", "));
const esc = (s = "") => s.replace(/\|/g, "\\|");
const fmtPhone = (p: string) => `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5, 7)} ${p.slice(7)}`;

const OWNER_LABEL: Record<string, string> = {
  "a-devis-contact-communaute-partenaires-documents-ia":
    "a. Devis, contact, communauté, partenaires, documents, IA, notifications",
  "b-boutique-marketplace-vendeur": "b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations",
  "c-academy-formateur": "c. Academy, espace formateur, certificats",
  "d-client-prestataire": "d. Espace client, espace prestataire",
  "e-ambassadeurs": "e. Ambassadeurs",
  "f-admin": "f. Administration",
};

const done = ENDPOINTS.filter((e) => e.status === "done");
const ctxOf = (path: string) => contextOfPath(path.replace(/:[A-Za-z]+/g, "x"));
const byContext = new Map<BoundedContext | null, typeof ENDPOINTS>();
for (const e of ENDPOINTS) byContext.set(ctxOf(e.path), [...(byContext.get(ctxOf(e.path)) ?? []), e]);
const todo = ENDPOINTS.filter((e) => e.status === "todo");

let md = `# Contrat de l'API SEN AURA TECH

> Fichier généré par \`npm run contract\` depuis \`src/services/api/contract/endpoints.ts\` — ne pas modifier à la main.
> C'est la spécification que le backend Rust doit respecter, et celle que simule le mode démo du frontend.

## Modes du frontend

| \`NEXT_PUBLIC_API_MODE\` | Comportement |
| --- | --- |
| \`mock\` (défaut) | Aucun backend. Un faux serveur tourne dans le navigateur (\`src/services/api/transport/mock/\`) avec des données de démonstration persistées dans le localStorage (\`sat_mock_db_v1\`). Badge « Mode démo » dans le pied de page et la barre des espaces ; un clic dessus réinitialise les données. |
| \`http\` | Les appels partent vers \`/api/*\` (vrai backend). |

Toute communication réseau passe par \`src/services/api\` : \`request(method, path, { body, query, headers })\` → \`{ ok, status, data, error }\`.
Le code pas encore migré utilise \`authFetch\` (même signature que \`fetch\`) ; en mode démo il est servi par le faux serveur.

## Conventions

- Corps JSON. Succès : \`{ "success": true, ...données }\`. Échec : \`{ "success": false, "error": "message en français" }\`.
- Authentification « httpOnly pur » : la session est portée **uniquement** par des cookies httpOnly posés par le serveur,
  \`sat_session\` (7 jours) et \`sat_consultation\` (« Voir comme », 15 min, prioritaire s'il est valable), renvoyés par le
  navigateur (\`credentials: "include"\`). Le frontend ne reçoit, ne garde et n'envoie **aucun jeton** (pas d'en-tête
  \`Authorization\`, pas de \`token\` dans les réponses) ; il relit l'état par \`GET /api/auth/session\`.
- Session : \`{ sub, role, activeProfile, sessionVersion, readOnly?, impersonatedBy?, exp }\`. \`role\` = profil actif.
  Changer ou réinitialiser le PIN, suspendre, supprimer ou changer le rôle d'un compte incrémente sa \`sessionVersion\` :
  ses sessions ouvertes deviennent invalides (401) ; après son propre changement de PIN, la session de l'appareil est réémise.
- CSRF : le serveur réel refuse toute méthode autre que GET dont l'en-tête \`Origin\` n'est pas autorisé
  (403 « Origine de la requête non autorisée. ») ; le faux serveur ne le simule pas.
- Colonne « Accès » : \`public\`, \`connecté\` (toute session valide) ou liste de rôles — **l'ADMIN passe toujours**.
- Session « Voir comme » (\`readOnly\`, 15 min, journalisée) : toute méthode autre que GET → **403** (sauf \`POST /api/auth/logout\`).
- Codes : 400 invalide · 401 pas de session · 403 rôle / propriétaire / lecture seule · 404 introuvable · 409 doublon · 413 trop lourd · 415 type refusé.
- Cloisonnement : chacun ne voit que ses données (vendeur → ses produits et les commandes qui les contiennent ; formateur → ses formations ;
  client, prestataire, ambassadeur, partenaire → les leurs). L'admin voit tout. La configuration du site est **globale**.
- Paiements Wave / Orange Money : jamais de faux « payé » (EN_ATTENTE → PAYÉ par action admin). IA : réponses simulées marquées « mode démo ».

## Domaines et futurs microservices

Chaque route appartient à un domaine métier (\`src/services/api/contexts.ts\`). Aujourd'hui tout est servi par la même adresse ;
chaque domaine pourra devenir un service indépendant (sa base de données, ses règles) : il suffira de renseigner
\`NEXT_PUBLIC_API_URL_<DOMAINE>\` (ex. \`NEXT_PUBLIC_API_URL_COMMERCE\`), ou de router par préfixe dans une passerelle.
Un service ne lit jamais la base d'un autre ; la session (cookie httpOnly) émise par « identite » est acceptée par tous.

| Domaine | Futur service | Préfixes | Routes |
| --- | --- | --- | --- |
${(Object.entries(CONTEXTS) as [BoundedContext, (typeof CONTEXTS)[BoundedContext]][])
  .map(
    ([key, c]) =>
      `| ${c.label} (\`${key}\`) | \`${c.service}\` | ${c.prefixes.map((p) => `\`${p}\``).join(", ")} | ${byContext.get(key)?.length ?? 0} |`,
  )
  .join("\n")}
${
  byContext.get(null)?.length
    ? `\n⚠️ Routes sans domaine : ${byContext
        .get(null)!
        .map((e) => `\`${e.method} ${e.path}\``)
        .join(", ")}\n`
    : ""
}
## Comptes TEST (mode démo uniquement)

En mode démo, la fenêtre de connexion (« Espace client ») affiche un bouton par compte (« Comptes de démonstration ») : un clic passe par la connexion normale téléphone + PIN. On peut aussi saisir le numéro et le PIN à la main. Ces comptes n'existent pas sur le vrai backend.

| Rôle | Nom | Téléphone | PIN | Données |
| --- | --- | --- | --- | --- |
${TEST_ACCOUNTS.map((a) => `| ${a.label} (\`${a.role}\`) | ${a.fullName} | ${fmtPhone(a.phone)} | \`${a.pin}\` | ${esc(a.notes)} |`).join("\n")}

Réinitialiser les données : clic sur le badge « Mode démo », ou \`window.__satMock.reset()\` dans la console.
5 PIN faux de suite bloquent le compte 15 minutes (comme en production).

## Socle — contrat figé (simulé en mode démo)

${done
  .map((e) => {
    const ctx = ctxOf(e.path);
    const lines = [
      `### \`${e.method} ${e.path}\``,
      "",
      `- **Domaine** : ${ctx ? `${CONTEXTS[ctx].label} → \`${CONTEXTS[ctx].service}\`` : "non répertorié"}`,
      `- **Accès** : ${auth(e.auth)}`,
    ];
    if (e.permission) lines.push(`- **Permission d'équipe** : \`${e.permission.resource}\` : ${e.permission.action}`);
    if (e.request) lines.push(`- **Requête** : ${e.request}`);
    if (e.response) lines.push(`- **Réponse** : ${e.response}`);
    if (e.errors?.length) lines.push(`- **Erreurs** : ${e.errors.map((x) => `${x.status} ${x.when}`).join(" ; ")}`);
    if (e.notes) lines.push(`- **Notes** : ${e.notes}`);
    return lines.join("\n");
  })
  .join("\n\n")}

Types (\`AccountDTO\`, \`SessionDTO\`, \`ProfileRowDTO\`, \`UploadResultDTO\`, \`ProductDTO\`…) : \`src/services/api/contract/types.ts\`.
Règles des médias : \`src/services/api/contract/media.ts\`.

## À spécifier par domaine (appelés aujourd'hui par le frontend)

Chaque agent de domaine : compléter l'entrée (requête, réponse, erreurs) dans \`endpoints.ts\`, ajouter le handler simulé dans
\`transport/mock/handlers/\`, créer \`endpoints/<domaine>.ts\`, migrer les fichiers listés, puis relancer \`npm run contract\`.

${Object.entries(OWNER_LABEL)
  .map(([owner, label]) => {
    const rows = todo.filter((e) => e.owner === owner);
    return `### ${label} (${rows.length})

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |
${rows.map((e) => `| ${e.method} | \`${e.path}\` | ${auth(e.auth)} | ${(e.usedBy || []).map((u) => `\`${u}\``).join("<br>") || "—"} | ${esc(e.notes)} |`).join("\n")}`;
  })
  .join("\n\n")}
`;

fs.writeFileSync(path.join(root, "API_CONTRACT.md"), md);
console.log(`API_CONTRACT.md : ${done.length} routes du socle, ${todo.length} à faire.`);
