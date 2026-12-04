/**
 * Recopie le contrat du backend (../api/contracts/v1/contrat.json, produit par
 * `python3 outils/exporter_contrat_json.py`) dans scripts/conformite/contrat-v1.json.
 * Usage : `npm run contrat:sync`. Le frontend ne dépend jamais de ../api au build : seule cette copie est lue.
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../../../api/contracts/v1/contrat.json", import.meta.url));
const cible = fileURLToPath(new URL("./contrat-v1.json", import.meta.url));
if (!fs.existsSync(source)) {
  console.error(
    `Contrat du backend introuvable : ${source}\nLancez d'abord, dans api/ : python3 outils/exporter_contrat_json.py`,
  );
  process.exit(1);
}
fs.copyFileSync(source, cible);
const { empreinte, routes, dto } = JSON.parse(fs.readFileSync(cible, "utf8"));
console.log(`Contrat recopié : ${routes.length} routes, ${Object.keys(dto).length} DTO (empreinte ${empreinte}).`);
