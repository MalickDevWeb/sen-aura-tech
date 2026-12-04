/**
 * Commerce v1 (mappers/commerce.ts) : champs d'annulation d'une commande (client, admin, espace client), parrainage
 * accepté au passage de commande, fiche boutique avec la note du vendeur. Réponse type Rust/Postgres + faux serveur.
 */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const commerce = await jiti.import("@/services/api/mappers/commerce.ts");
const shop = await jiti.import("@/services/api/mappers/shop.ts");
const w = await jiti.import("@/services/api/mappers/workspace.ts");
const docs = await jiti.import("@/services/api/mappers/documents.ts");

const rustCancelled = {
  id: "CMD-2026-0042",
  status: "annulee",
  payment_status: "en_attente",
  cancelled_at: "2026-12-03T10:00:00Z",
  cancel_reason: "expiree",
  can_cancel: "false",
  items: [],
};
const o = shop.toShopOrder(rustCancelled);
check(
  o.status === "ANNULEE" && o.cancelReason === "EXPIREE" && o.cancelledAt === "2026-12-03T10:00:00Z",
  "annulation : statut, motif (casse corrigée) et date lus",
  JSON.stringify(o),
);
check(o.canCancel === false, "can_cancel « false » (texte) → false");
check(shop.toShopOrder({ id: "x", cancel_reason: "PAR_ERREUR" }).cancelReason === undefined, "motif inconnu → absent");
check(shop.toShopOrder({ id: "x" }).canCancel === undefined, "canCancel absent → absent (pas de bouton « Annuler »)");
const co = w.toClientOrder({ ...rustCancelled, cancel_reason: "client", cancel_comment: "En double." });
check(co.cancelReason === "CLIENT" && co.cancelComment === "En double.", "espace client : motif et commentaire");

const checkout = shop.toCheckoutResponse({
  order: { id: "CMD-2026-0043" },
  payment: { method: "wave", amount_fcfa: "1000", reference: "CMD-2026-0043" },
  referrer_accepted: "true",
});
check(checkout.referrerAccepted === true, "referrer_accepted « true » → true");
check(
  shop.toCheckoutResponse({ order: {}, payment: {} }).referrerAccepted === undefined,
  "sans code de parrainage : referrerAccepted absent",
);

const shopProfile = commerce.toVendorShopProfile({
  vendor_id: "v1",
  shop_name: "Sall Tech Store",
  is_open: "true",
  rating: "4.7",
  reviews_count: "3",
  updated_at: "2026-12-01T08:00:00Z",
});
check(
  shopProfile.rating === 4.7 && shopProfile.reviewsCount === 3,
  "note publique (NUMERIC en texte) et nombre d'avis",
);
check(commerce.toVendorShopProfile({ vendor_id: "v1" }).rating === undefined, "boutique sans note : rating absent");

const invoiceDoc = docs.toMyDocument({ id: "FAC-2026-0001", document_type: "invoice", source_id: "CMD-2026-0001" });
check(invoiceDoc.sourceId === "CMD-2026-0001", "facture : sourceId (commande facturée) lu");

// Réponses du faux serveur : aucune valeur du contrat perdue
await login("771000001", "1111");
const raw = await call("GET", "/api/client/orders");
keeps(
  raw.data.orders,
  raw.data.orders.map(w.toClientOrder),
  `commandes du client avec annulation (${raw.data.orders.length})`,
);
const mine = await call("GET", "/api/orders");
keeps(mine.data.orders, mine.data.orders.map(shop.toShopOrder), "commandes (forme complète)");
await login("771000003", "3333");
const prof = await call("GET", "/api/vendor/profile");
keeps(prof.data.profile, commerce.toVendorShopProfile(prof.data.profile), "fiche boutique avec note");
