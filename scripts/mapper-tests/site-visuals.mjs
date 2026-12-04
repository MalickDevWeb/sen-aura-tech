/** Visuels du site (mappers/site-visuals.ts) : visuel en place et brouillons (réponse type Rust et faux serveur). */
import { call, check, jiti, keeps, login, logout } from "./_harness.mjs";

const { toSiteVisual, toVisualDraft, toVisualChange } = await jiti.import("@/services/api/mappers/site-visuals.ts");

/* ---------------- Réponse « Rust » (snake_case) ---------------- */
const rust = toVisualDraft({
  id: "VIS-0007",
  slot: "banniere.boutique",
  url: "https://res.cloudinary.com/senauratech/image/upload/v1/sen_aura_tech_showcase/boutique.gif",
  reason: "REMPLACE",
  author_id: "usr-1",
  created_at: "2026-12-04T10:00:00Z",
});
check(
  rust.id === "VIS-0007" && rust.authorId === "usr-1" && rust.reason === "REMPLACE" && rust.createdAt.startsWith("2026-12-04"),
  "brouillon : snake_case → forme du contrat",
);
check(toVisualDraft({ reason: "EFFACE" }).reason === "RETIRE", "raison inconnue → RETIRE (brouillon toujours restaurable)");
const visual = toSiteVisual({ slot: "rejoindre.hero", url: "https://x.sn/a.webp", updated_at: "2026-12-04T10:00:00Z", updated_by: "usr-1" });
check(visual.updatedBy === "usr-1" && visual.alt === undefined, "visuel : updated_by lu, alt absent reste absent");
check(toVisualChange({ visual: { slot: "rejoindre.hero", url: "https://x.sn/a.webp" } }).draft === undefined, "changement sans ancien visuel : draft absent");

/* ---------------- Faux serveur ---------------- */
await login("771000009", "9999");
await call("PUT", "/api/v1/contenu/admin/visuels/banniere.academy", { url: "https://x.sn/a.webp", alt: "Academy" });
const raw = (await call("PUT", "/api/v1/contenu/admin/visuels/banniere.academy", { url: "https://x.sn/b.gif" })).data;
keeps(raw, toVisualChange(raw), "remplacement du faux serveur (visuel + brouillon)");
await call("DELETE", "/api/v1/contenu/admin/visuels/banniere.academy");
logout();
