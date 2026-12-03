/** Commerce (mappers/shop.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, same } from "./_harness.mjs";

const shop = await jiti.import("@/services/api/mappers/shop.ts");

const rustOrder = {
  id: "CMD-2026-0007",
  user_id: "u1",
  user_name: "Awa Ndiaye",
  total_fcfa: "545000",
  payment_method: "WAVE",
  payment_status: "PAID??",
  shipping_address: "Sacré-Cœur 3",
  region: "Dakar",
  created_at: "2026-12-03T10:00:00Z",
  status: "en_preparation",
  vendor_ids: ["v1"],
  items: [
    {
      quantity: "1",
      line_total_fcfa: "545000",
      product: {
        id: "p1",
        name: "HP ProBook",
        category: "Ordinateurs",
        brand: "HP",
        price_fcfa: "545000",
        stock: "4",
        image_url: "https://x/pc.png",
        description: "",
        specs: { RAM: "16 Go" },
        vendor_id: "v1",
        vendor_name: "Sall Tech",
      },
    },
  ],
};
const order = shop.toShopOrder(rustOrder);
check(
  order.totalFCFA === 545000 && order.items[0].product.priceFCFA === 545000 && order.items[0].lineTotalFCFA === 545000,
  "montants NUMERIC (texte) → nombres",
);
check(order.paymentMethod === "wave" && order.status === "EN_PREPARATION", "valeurs fermées : casse corrigée");
check(order.paymentStatus === "EN_ATTENTE", "paiement illisible → EN_ATTENTE (jamais un faux « payé »)");
check(
  order.items[0].product.image === "https://x/pc.png" && order.items[0].product.vendorName === "Sall Tech",
  "alias image_url → image, vendeur de la ligne",
);
check(same(order.items[0].product.specs, { RAM: "16 Go" }), "caractéristiques : clés conservées");
const checkout = shop.toCheckoutResponse({
  order: rustOrder,
  payment: { method: "orange_money", status: "SUCCES", amount_fcfa: 545000, reference: "CMD-2026-0007" },
});
check(checkout.payment.status === "EN_ATTENTE", "commande : paiement toujours EN_ATTENTE, quoi que dise la réponse");
const pro = shop.toProfessional({
  id: 3,
  name: "Moussa Diop",
  location: "Dakar",
  reviews: "120",
  rating: "4.9",
  available: null,
});
check(
  pro.fullName === "Moussa Diop" &&
    pro.region === "Dakar" &&
    pro.reviewsCount === 120 &&
    pro.rating === 4.9 &&
    pro.available === true,
  "pro : anciens noms (name, location, reviews) et disponibilité par défaut",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
const products = (await call("GET", "/api/db/products")).data.products;
keeps(products, products.map(shop.toProduct), `produits publics (${products.length})`);
await login("771000003", "3333");
const vOrders = (await call("GET", "/api/vendor/orders")).data.orders;
keeps(vOrders, vOrders.map(shop.toVendorOrder), `commandes du vendeur (${vOrders.length})`);
const vProducts = (await call("GET", "/api/vendor/products")).data.products;
keeps(vProducts, vProducts.map(shop.toVendorProduct), `produits du vendeur (${vProducts.length})`);
await login("771000009", "9999");
const aOrders = (await call("GET", "/api/db/orders")).data.orders;
keeps(aOrders, aOrders.map(shop.toShopOrder), `commandes admin (${aOrders.length})`);
const bookings = (await call("GET", "/api/db/bookings")).data.bookings;
keeps(bookings, bookings.map(shop.toMarketplaceBooking), `réservations admin (${bookings.length})`);
