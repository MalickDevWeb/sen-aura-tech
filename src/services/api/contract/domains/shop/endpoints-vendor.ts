/** Contrat API, domaine b : espace vendeur (produits, commandes, fiche boutique). */
import type { EndpointSpec } from "../../endpoints";
import { B, E400_FIELDS, E401, E403_ROLE, PRODUCT_RULES } from "./endpoint-common";

export const SHOP_VENDOR_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Espace vendeur : produits ---------------- */
  {
    id: "vendor.products.list",
    method: "GET",
    path: "/api/vendor/products",
    auth: ["VENDEUR"],
    response: "{ count: number, products: VendorProductDTO[] } (plus récents d'abord, tous statuts)",
    errors: [E401, E403_ROLE],
    notes: "Uniquement les produits dont vendorId = utilisateur du jeton. ADMIN : tout le catalogue.",
    status: "done",
    owner: B,
  },
  {
    id: "vendor.products.create",
    method: "POST",
    path: "/api/vendor/products",
    auth: ["VENDEUR"],
    request: `ProductInputDTO (name, category, priceFCFA, stock, mainMediaUrl obligatoires ; status PUBLIE|BROUILLON, défaut PUBLIE). ${PRODUCT_RULES}`,
    response: "201 { product: VendorProductDTO }",
    errors: [
      E400_FIELDS,
      E401,
      {
        status: 403,
        when: "Rôle, lecture seule, ou boutique en attente de validation (« Votre boutique est en attente de validation… »)",
      },
    ],
    notes:
      "id généré par le serveur ; vendorId = sub ; vendorName = nom de la fiche boutique. Un produit PUBLIE apparaît aussitôt dans GET /api/db/products (boutique publique).",
    status: "done",
    owner: B,
  },
  {
    id: "vendor.products.update",
    method: "PUT",
    path: "/api/vendor/products/:id",
    auth: ["VENDEUR"],
    request: `ProductInputDTO partiel (ex. { stock }). ${PRODUCT_RULES}`,
    response: "{ product: VendorProductDTO }",
    errors: [
      E400_FIELDS,
      E401,
      {
        status: 403,
        when: "Produit d'un autre vendeur (« Ce produit appartient à une autre boutique. ») ou produit SUSPENDU par l'admin",
      },
      { status: 404, when: "Produit introuvable" },
    ],
    status: "done",
    owner: B,
  },
  {
    id: "vendor.products.delete",
    method: "DELETE",
    path: "/api/vendor/products/:id",
    auth: ["VENDEUR"],
    response: "{ id }",
    errors: [E401, { status: 403, when: "Produit d'un autre vendeur" }, { status: 404, when: "Produit introuvable" }],
    notes: "Les commandes passées gardent leur instantané du produit.",
    status: "done",
    owner: B,
  },

  /* ---------------- Espace vendeur : commandes ---------------- */
  {
    id: "vendor.orders.list",
    method: "GET",
    path: "/api/vendor/orders",
    auth: ["VENDEUR"],
    response: "{ count: number, orders: VendorOrderDTO[] } (plus récentes d'abord)",
    errors: [E401, E403_ROLE],
    notes:
      "Commandes contenant au moins une ligne dont product.vendorId = sub. `items` = SES lignes seulement, `vendorSubtotalFCFA` = leur somme ; " +
      "`isShared` vrai si d'autres vendeurs sont présents ; `canUpdateStatus` = !isShared && statut non terminal. Le total global n'est jamais renvoyé.",
    status: "done",
    owner: B,
  },
  {
    id: "vendor.orders.status",
    method: "PUT",
    path: "/api/vendor/orders/:id/status",
    auth: ["VENDEUR"],
    request: "{ status: EN_ATTENTE | EN_PREPARATION | EXPEDIEE | LIVREE | ANNULEE }",
    response: "{ order: VendorOrderDTO }",
    errors: [
      E400_FIELDS,
      E401,
      {
        status: 403,
        when: "Commande partagée avec d'autres vendeurs (« Cette commande contient aussi des articles d'autres boutiques : son statut est géré par SEN AURA TECH. »)",
      },
      { status: 404, when: "Commande introuvable ou ne contenant aucun produit du vendeur" },
      { status: 409, when: "Commande déjà LIVREE / ANNULEE, ou annulation d'une commande déjà expédiée" },
    ],
    notes: "ANNULEE restitue le stock des lignes. Journalisé (auditLog).",
    status: "done",
    owner: B,
  },

  /* ---------------- Espace vendeur : fiche boutique ---------------- */
  {
    id: "vendor.profile.get",
    method: "GET",
    path: "/api/vendor/profile",
    auth: ["VENDEUR"],
    response: "{ profile: VendorShopProfileDTO | null }",
    errors: [E401, E403_ROLE],
    notes: "Fiche de la boutique du vendeur du jeton uniquement.",
    status: "done",
    owner: B,
  },
  {
    id: "vendor.profile.save",
    method: "POST",
    path: "/api/vendor/profile",
    auth: ["VENDEUR"],
    request:
      "VendorShopProfileInputDTO — shopName 2–120 (obligatoire) ; category ≤ 150 ; region ≤ 60 ; address ≤ 200 ; phone vide ou sénégalais (9 chiffres, 70/71/75/76/77/78/33) ; " +
      "description ≤ 3000 ; guarantees ≤ 2000 (une par ligne) ; logo vide ou média (mêmes formats que mainMediaUrl) ; isOpen booléen.",
    response: "{ profile: VendorShopProfileDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE],
    notes:
      "Le nouveau shopName est recopié dans vendorName de ses produits. isOpen=false : ses produits ne peuvent plus être commandés (409 au paiement).",
    status: "done",
    owner: B,
  },
];
