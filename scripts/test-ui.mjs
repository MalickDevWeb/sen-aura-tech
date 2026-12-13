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

// Réseaux : seuls les liens HTTPS actifs apparaissent; les communautés ne sont pas des profils sameAs SEO
const { activeSocialLinks, normalizeSocialLinks } = await jiti.import("@/config/system-config/social-links.ts");
const { structuredDataForSite } = await jiti.import("@/app/router/structured-data.ts");
const socialLinks = [
  {
    id: "instagram",
    name: "Instagram",
    url: "https://instagram.com/senauratech",
    platform: "instagram",
    kind: "profile",
    enabled: true,
  },
  {
    id: "hidden",
    name: "Threads",
    url: "https://threads.net/@senauratech",
    platform: "threads",
    kind: "profile",
    enabled: false,
  },
  { id: "empty", name: "Discord", url: "", platform: "discord", kind: "community", enabled: true },
  {
    id: "group",
    name: "Groupe WhatsApp",
    url: "https://chat.whatsapp.com/example",
    platform: "whatsapp",
    kind: "community",
    enabled: true,
  },
  { id: "unsafe", name: "Bad link", url: "javascript:alert(1)", platform: "other", kind: "profile", enabled: true },
];
check(
  activeSocialLinks(socialLinks)
    .map((link) => link.id)
    .join() === "instagram,group",
  "liens sociaux : désactivés, vides et non-HTTPS masqués",
);
const graph = structuredDataForSite(socialLinks)["@graph"];
const organization = graph.find((entry) => entry["@type"] === "Organization");
check(
  organization.sameAs.join() === "https://instagram.com/senauratech",
  "SEO : sameAs ne contient que les profils officiels actifs",
);
const migratedSocials = normalizeSocialLinks(undefined, {
  linkedin: "",
  x: "",
  twitter: "https://x.com/senauratech",
  instagram: "",
  youtube: "",
  facebook: "",
  tiktok: "",
  whatsappGroup: "https://chat.whatsapp.com/example",
  whatsappChannel: "https://chat.whatsapp.com/example",
  telegramChannel: "",
});
check(
  migratedSocials.find((link) => link.id === "x")?.url === "https://x.com/senauratech" &&
    migratedSocials.find((link) => link.id === "whatsapp-channel")?.url === "",
  "migration : anciens réglages conservés sans dupliquer le groupe WhatsApp",
);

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
