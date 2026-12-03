/** Avis et fiabilité (mappers/reviews.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, same } from "./_harness.mjs";

const r = await jiti.import("@/services/api/mappers/reviews.ts");

const rustReview = {
  id: "AV-100",
  subject_type: "booking",
  subject_id: "RES-003",
  subject_label: "Plomberie",
  target_user_id: "PRO-002",
  target_name: "Abdoulaye Mbaye",
  target_role: "professional",
  author_id: "u1",
  author_name: "Awa Ndiaye",
  rating: "4",
  criteria: { ponctualite: "5", qualite: 4, note: "?" },
  comment: null,
  status: "publie",
  created_at: "2026-11-21T10:00:00Z",
};
const review = r.toReview(rustReview);
check(
  review.subjectType === "BOOKING" && review.targetRole === "PROFESSIONAL" && review.status === "PUBLIE",
  "valeurs fermées : casse corrigée",
);
check(
  review.rating === 4 && same(review.criteria, { ponctualite: 5, qualite: 4 }),
  "notes en texte → nombres ; note de critère illisible écartée",
);
check(review.comment === "", "commentaire null → texte vide");
check(
  r.toReview({ id: "AV-X", status: "EN_REVUE" }).status === "MASQUE",
  "statut d'avis inconnu → MASQUE (jamais publié sans le serveur)",
);

const row = r.toReliabilityRow({
  user_id: "PRO-002",
  name: "Abdoulaye Mbaye",
  phone: "+221 78 432 18 90",
  roles: ["professional", "ADMIN", "vendeur"],
  account_status: "suspended",
  has_account: "true",
  average: "1.70",
  count: "3",
  low_count: "3",
  level: "risque",
  last_review_at: null,
});
check(
  row.average === 1.7 && row.count === 3 && row.lowCount === 3 && row.hasAccount === true,
  "fiabilité : nombres et booléen en texte",
);
check(
  same(row.roles, ["PROFESSIONAL", "VENDEUR"]) && row.accountStatus === "SUSPENDED" && row.level === "RISQUE",
  "rôles (inconnu écarté), statut du compte, niveau",
);
check(
  r.toReliabilitySummary({ average: 5, count: 1, level: "EXCELLENT" }).level === "NOUVEAU",
  "niveau inconnu → NOUVEAU (jamais un faux « fiable »)",
);
const item = r.toReviewableItem({
  subject_type: "order",
  subject_id: "CMD-1",
  subject_label: "Commande",
  target_name: "Sall Tech",
  target_role: "vendeur",
  date: "2026-11-21",
});
check(
  item.subjectType === "ORDER" && item.targetRole === "VENDEUR" && item.date === "2026-11-21",
  "élément à noter : type et rôle normalisés",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
await login("771000001", "1111");
const pending = (await call("GET", "/api/reviews/pending")).data.items;
keeps(pending, pending.map(r.toReviewableItem), `éléments à noter du client (${pending.length})`);
await login("771000002", "2222");
const received = (await call("GET", "/api/reviews/received")).data;
keeps(received.reviews, received.reviews.map(r.toReview), `avis reçus du prestataire (${received.reviews.length})`);
keeps(received.summary, r.toReliabilitySummary(received.summary), "résumé de fiabilité du prestataire");
await login("771000009", "9999");
const rows = (await call("GET", "/api/admin/reliability")).data.rows;
keeps(rows, rows.map(r.toReliabilityRow), `fiabilité admin (${rows.length})`);
const all = (await call("GET", "/api/admin/reviews")).data.reviews;
keeps(all, all.map(r.toReview), `avis admin (${all.length})`);
