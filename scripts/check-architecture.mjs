/**
 * Contrôle des frontières de l'architecture (DDD léger, préparation microservices).  Usage : `npm run check:arch`
 *
 *  R1  shared/, services/, config/ n'importent jamais features/ ni app/            (les briques ne connaissent pas les métiers)
 *  R2  un feature n'est utilisé que par son index.ts (@/features/x), pas par ses fichiers internes
 *  R3  les règles métier (src/domains/<domaine>/, shared/domain/) sont PURES : pas de React, Next, réseau, stockage,
 *      interface ni feature (seulement @/shared/domain, @/shared/validation, zod et les fichiers du même domaine)
 *  R4  un domaine n'importe pas un autre domaine (futurs microservices indépendants : on passe par un identifiant)
 *
 * Sortie : liste des écarts ; code 1 s'il y en a (à brancher dans la CI).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");

/** Exceptions documentées dans ARCHITECTURE.md (chargement à la demande). */
const ALLOWED_DEEP = new Set([
  "src/app/App/GlobalOverlays.tsx -> @/features/shop/components/CartDrawer",
  "src/app/App/App.tsx -> @/features/admin/components/MaintenanceControlPanel",
]);

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
  }
})(SRC);

const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
const problems = [];

for (const abs of files) {
  const rel = path.relative(ROOT, abs).split(path.sep).join("/");
  const code = fs.readFileSync(abs, "utf8");
  const inShared = /^src\/(shared|services|config)\//.test(rel);
  const featureMatch = /^src\/features\/([^/]+)\//.exec(rel);
  const ownFeature = featureMatch?.[1];
  const domainMatch = /^src\/domains\/([^/]+)\//.exec(rel);
  const isDomain = !!domainMatch || /^src\/shared\/domain\//.test(rel);

  for (const m of code.matchAll(IMPORT_RE)) {
    const spec = m[1] || m[2];
    if (!spec) continue;

    // R1
    if (inShared && /^@\/(features|app)(\/|$)/.test(spec)) problems.push(`R1 ${rel} importe ${spec}`);

    // R2
    const deep = /^@\/features\/([^/]+)\/(.+)$/.exec(spec);
    if (deep && deep[1] !== ownFeature && !ALLOWED_DEEP.has(`${rel} -> ${spec}`)) {
      problems.push(`R2 ${rel} importe l'intérieur de « ${deep[1]} » (${spec}) : passer par @/features/${deep[1]}`);
    }

    // R3
    if (isDomain) {
      const pure =
        spec.startsWith(".") ||
        spec === "@/shared/domain" ||
        spec.startsWith("@/shared/domain/") ||
        spec === "@/shared/validation" ||
        spec === "zod";
      const otherDomain = /^@\/domains\/([^/]+)/.exec(spec);
      if (otherDomain && domainMatch && otherDomain[1] !== domainMatch[1]) {
        problems.push(`R4 ${rel} importe le domaine « ${otherDomain[1]} » : un domaine ne dépend pas d'un autre`);
      } else if (!pure) problems.push(`R3 ${rel} (règle métier) importe ${spec} : une règle métier doit rester pure`);
    }
  }
}

if (problems.length) {
  console.log(`Architecture : ${problems.length} écart(s)\n`);
  for (const p of problems.sort()) console.log("  " + p);
  process.exit(1);
}
console.log(`Architecture : OK (${files.length} fichiers contrôlés)`);
