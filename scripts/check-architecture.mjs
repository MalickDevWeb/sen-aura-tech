/**
 * Contrôle des frontières de l'architecture (DDD léger, préparation microservices).  Usage : `npm run check:arch`
 *
 *  R1  shared/, services/, config/ n'importent jamais features/ ni app/            (les briques ne connaissent pas les métiers)
 *  R2  un feature n'est utilisé que par son index.ts (@/features/x), pas par ses fichiers internes
 *  R3  les règles métier (src/domains/<domaine>/, shared/domain/) sont PURES : pas de React, Next, réseau, stockage,
 *      interface ni feature (seulement @/shared/domain, @/shared/validation, zod et les fichiers du même domaine)
 *  R4  un domaine n'importe pas un autre domaine (futurs microservices indépendants : on passe par un identifiant)
 *  R5  toute réponse de l'API passe par un mappeur (services/api/mappers/) : dans endpoints/, chaque request(...)
 *      est enveloppé par mapped(...) ou par une fonction locale qui appelle mapped ; hors de la couche API,
 *      personne n'importe le transport ni n'appelle request() directement
 *
 * Ports et adaptateurs (AVERTISSEMENTS tant que la migration n'est pas finie ; `--strict` les rend bloquants) :
 *  R6  liens WhatsApp (wa.me) et window.open uniquement dans services/notifications (contact.ts, messages/*)
 *  R7  localStorage / sessionStorage uniquement via @/shared/storage (couches techniques exceptées)
 *  R8  plus d'import de l'ancien « whatsappHelper » : utiliser @/services/notifications et @/services/payments
 *  R9  un module (features/x) n'importe pas un autre module : registre des modules ou contrat @/shared/shell
 *  R10 un module ne lit pas le store ni l'event-bus directement : useSession / useCart / useAppEvent (@/shared/shell)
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
const warnings = [];
const STRICT = process.argv.includes("--strict");

/** Couches techniques autorisées à toucher directement le stockage du navigateur (R7). */
const STORAGE_OWNERS = /^src\/(shared\/storage|shared\/state|services\/api|config\/system-config)\//;
const R6_RE = /wa\.me\/|api\.whatsapp\.com|window\.open\(/;
const R7_RE = /\b(localStorage|sessionStorage)\s*\.\s*(getItem|setItem|removeItem|clear)\b/;

for (const abs of files) {
  const rel = path.relative(ROOT, abs).split(path.sep).join("/");
  const code = fs.readFileSync(abs, "utf8");
  const inShared = /^src\/(shared|services|config)\//.test(rel);
  const featureMatch = /^src\/features\/([^/]+)\//.exec(rel);
  const ownFeature = featureMatch?.[1];
  const domainMatch = /^src\/domains\/([^/]+)\//.exec(rel);
  const isDomain = !!domainMatch || /^src\/shared\/domain\//.test(rel);

  // R6 – R7 (avertissements)
  if (!rel.startsWith("src/services/notifications/")) {
    code.split("\n").forEach((line, i) => {
      if (R6_RE.test(line))
        warnings.push(`R6 ${rel}:${i + 1} lien WhatsApp / window.open : passer par @/services/notifications`);
    });
  }
  if (!STORAGE_OWNERS.test(rel)) {
    code.split("\n").forEach((line, i) => {
      if (R7_RE.test(line))
        warnings.push(`R7 ${rel}:${i + 1} stockage direct : passer par @/shared/storage (appStorage)`);
    });
  }

  for (const m of code.matchAll(IMPORT_RE)) {
    const spec = m[1] || m[2];
    if (!spec) continue;

    // R8 (avertissement)
    if (/whatsappHelper$/.test(spec) && !rel.startsWith("src/services/notifications/")) {
      warnings.push(`R8 ${rel} importe ${spec} (obsolète) : @/services/notifications ou @/services/payments`);
    }

    // R9 – R10 (avertissements)
    const other = /^@\/features\/([^/]+)/.exec(spec);
    if (ownFeature && other && other[1] !== ownFeature) {
      warnings.push(`R9 ${rel} importe le module « ${other[1]} » : registre des modules ou @/shared/shell`);
    }
    if (ownFeature && /^@\/shared\/state\/(store|event-bus)$/.test(spec)) {
      warnings.push(`R10 ${rel} importe ${spec} : useSession / useCart / useAppEvent (@/shared/shell)`);
    }

    // R1
    if (inShared && /^@\/(features|app)(\/|$)/.test(spec)) problems.push(`R1 ${rel} importe ${spec}`);

    // R2
    const deep = /^@\/features\/([^/]+)\/(.+)$/.exec(spec);
    // `@/features/x/module` : déclaration légère du module pour le registre (seconde entrée publique autorisée)
    const isManifest = !!deep && deep[2] === "module";
    if (deep && !isManifest && deep[1] !== ownFeature && !ALLOWED_DEEP.has(`${rel} -> ${spec}`)) {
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

if (warnings.length) {
  console.log(`Ports et adaptateurs : ${warnings.length} avertissement(s) à migrer${STRICT ? " (mode strict)" : ""}\n`);
  for (const w of warnings.sort()) console.log("  " + w);
  console.log("");
  if (STRICT) problems.push(...warnings);
}

/* R5 : mappeurs obligatoires */
for (const abs of files) {
  const rel = path.relative(ROOT, abs).split(path.sep).join("/");
  const code = fs.readFileSync(abs, "utf8");
  if (/^src\/services\/api\/endpoints\//.test(rel)) {
    // fonctions locales qui enveloppent elles-mêmes mapped(...) (ex. withMessage)
    const wrappers = ["mapped"];
    for (const m of code.matchAll(/function\s+(\w+)[^{]*\{([\s\S]*?)\n\}/g))
      if (/\bmapped\(/.test(m[2])) wrappers.push(m[1]);
    const calls = code.match(/\brequest(?:<[^>]*>)?\(/g)?.length ?? 0;
    const wrapped = code.match(new RegExp(`\\b(?:${wrappers.join("|")})\\(\\s*request\\(`, "g"))?.length ?? 0;
    if (calls !== wrapped)
      problems.push(
        `R5 ${rel} : ${calls - wrapped} appel(s) request() sans mappeur (utiliser mapped(request(...), mappeur))`,
      );
  } else if (!/^src\/services\/api\//.test(rel)) {
    for (const m of code.matchAll(IMPORT_RE)) {
      const spec = m[1] || m[2];
      if (spec && /^@\/services\/api\/transport(\/|$)/.test(spec))
        problems.push(`R5 ${rel} importe le transport (${spec}) : passer par @/services/api ou un endpoint`);
    }
    if (/import\s*\{[^}]*\brequest\b[^}]*\}\s*from\s*["']@\/services\/api["']/.test(code))
      problems.push(`R5 ${rel} appelle request() directement : passer par un endpoint mappé`);
  }
}

if (problems.length) {
  console.log(`Architecture : ${problems.length} écart(s)\n`);
  for (const p of problems.sort()) console.log("  " + p);
  process.exit(1);
}
console.log(`Architecture : OK (${files.length} fichiers contrôlés)`);
