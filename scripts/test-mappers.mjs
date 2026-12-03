/**
 * Tests des mappeurs (réponses serveur → forme du contrat), sans navigateur.  Usage : `npm run test:mappers`
 *
 * Un fichier par domaine dans scripts/mapper-tests/ (outils communs : _harness.mjs). Chaque domaine vérifie :
 *  - une réponse « à la façon d'un backend Rust / Postgres » (snake_case, NUMERIC en texte, statuts en minuscules)
 *    donne la forme du contrat ;
 *  - les réponses du faux serveur, une fois mappées, ne perdent aucune valeur du contrat (keeps).
 */
import fs from "node:fs";
import { state } from "./mapper-tests/_harness.mjs";

const dir = new URL("./mapper-tests/", import.meta.url);
const files = fs
  .readdirSync(dir)
  .filter((n) => n.endsWith(".mjs") && !n.startsWith("_"))
  .sort((a, b) => (a === "core.mjs" ? -1 : b === "core.mjs" ? 1 : a.localeCompare(b)));
for (const name of files) {
  console.log(name.replace(".mjs", ""));
  await import(new URL(name, dir).href);
}
console.log(state.failed ? `\n${state.failed} échec(s)` : "\nLes mappeurs respectent le contrat");
process.exit(state.failed ? 1 : 0);
