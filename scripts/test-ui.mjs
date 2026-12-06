/**
 * Tests de l'interface partagée, sans navigateur. Usage : `npm run test:shell` (lancé après test-shell.mjs).
 * Recherche du catalogue (mots, début des mots longs) et verrou de défilement des fenêtres.
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

globalThis.window = globalThis;
const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

let failed = 0;
const check = (cond, label) => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}`);
  if (!cond) failed++;
};

// Recherche du catalogue : mots significatifs, début des mots longs (recherche de l'en-tête « plombier à Dakar »)
const { matchesQuery } = await jiti.import("@/shared/components/catalog/categoryGroups.ts");
check(
  matchesQuery("plombier à Dakar", "Papa", "Plomberie", "Dakar"),
  "« plombier à Dakar » trouve un pro Plomberie à Dakar",
);
check(!matchesQuery("plombier à Dakar", "Papa", "Électricité", "Dakar"), "… mais pas un électricien");
check(matchesQuery("ip", "Caméra IP") && !matchesQuery("cam", "Routeur"), "mots courts et saisie partielle inchangés");

// Fenêtres : la page ne défile plus dessous (html ET body), fenêtres empilées relâchées à la dernière fermeture
const lenisAppels = [];
globalThis.document = { documentElement: { style: { overflow: "" } }, body: { style: { overflow: "auto" } } };
globalThis.__lenis = { stop: () => lenisAppels.push("stop"), start: () => lenisAppels.push("start") };
const { lockPageScroll } = await jiti.import("@/shared/overlays/Dialog/scrollLock.ts");
const premiere = lockPageScroll();
const seconde = lockPageScroll();
const bloquee = document.documentElement.style.overflow === "hidden" && document.body.style.overflow === "hidden";
seconde();
seconde();
const encoreBloquee = document.documentElement.style.overflow === "hidden";
premiere();
check(bloquee && encoreBloquee, "fenêtre ouverte : html et body bloqués, tant qu'une fenêtre reste ouverte");
check(
  document.documentElement.style.overflow === "" && document.body.style.overflow === "auto",
  "dernière fenêtre fermée : valeurs d'avant restaurées",
);
check(lenisAppels.join() === "stop,start", "défilement doux suspendu puis relancé une seule fois");
delete globalThis.__lenis;

console.log(failed ? `\n${failed} cas en échec` : "\nRecherche et fenêtres : comportement attendu");
process.exit(failed ? 1 : 0);
