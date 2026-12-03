/**
 * Contrat API — domaine b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts.
 * Types : shop.types.ts. Schémas de validation (formulaires + faux serveur) : shop.schemas.ts.
 *
 * Règles multi-vendeurs (obligatoires, backend Rust compris) :
 * - un produit appartient au vendeur du jeton qui l'a créé (`vendorId` = `sub`) ; le corps ne choisit jamais le propriétaire ;
 * - un vendeur ne lit / modifie / supprime que SES produits (403 sinon) ;
 * - un vendeur ne voit que les commandes qui CONTIENNENT au moins un de ses produits, réduites à SES lignes et à
 *   SON sous-total (jamais le total global ni les lignes des autres vendeurs) ;
 * - il ne change le statut d'une commande que si TOUTES les lignes sont à lui (403 sinon : commande partagée gérée
 *   par SEN AURA TECH) ;
 * - les prix d'une commande sont relus côté serveur ; le paiement Wave / Orange Money est réglé hors site : la
 *   commande naît EN_ATTENTE (paiement EN_ATTENTE), seul l'admin passe le paiement à SUCCES.
 * - Toutes les entrées sont revalidées côté serveur avec les règles ci-dessous (400 `{ error, fieldErrors }`),
 *   texte brut uniquement (HTML / scripts refusés, séquences d'injection SQL refusées dans les champs courts),
 *   requêtes SQL paramétrées côté Rust.
 */
import type { EndpointError, EndpointSpec } from "../endpoints";

const B = "b-boutique-marketplace-vendeur" as const;
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_ROLE: EndpointError = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
const E400_FIELDS: EndpointError = { status: 400, when: "Corps invalide → { error, fieldErrors: { champ: message } }" };

const PRODUCT_RULES =
  "Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; " +
  "mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 (démo) ou blob: (démo), ≤ 1,5 Mo de texte ; " +
  "mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; " +
  "specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. " +
  "Clés inconnues ignorées (ownerId, vendorId, id…).";

export const SHOP_ENDPOINTS: EndpointSpec[] = [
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

  /* ---------------- Panier / commandes ---------------- */
  {
    id: "checkout.process",
    method: "POST",
    path: "/api/checkout/process",
    auth: "public",
    request:
      "CheckoutRequestDTO { items: [{ productId (A-Z a-z 0-9 _ -, ≤ 80), quantity 1–99 }] (1–50 lignes), paymentMethod: wave | orange_money, " +
      "customer: { fullName? (lettres, 2–80), phone? (sénégalais), address 3–200, region? ≤ 60 }, channel?: PANIER | EXPRESS }. " +
      "Sans session : fullName et phone obligatoires (commande invité).",
    response:
      '201 CheckoutResponseDTO { order: ShopOrderDTO, payment: { method, status: "EN_ATTENTE", amountFCFA, reference } }',
    errors: [
      E400_FIELDS,
      { status: 403, when: "Jeton « Voir comme » (lecture seule)" },
      { status: 404, when: 'Produit introuvable ou non publié (fieldErrors["items.N.productId"])' },
      { status: 409, when: "Stock insuffisant, ou boutique du vendeur fermée" },
    ],
    notes:
      "Prix relus côté serveur ; chaque ligne porte product.vendorId / vendorName (instantané) ; stock décrémenté. Commande EN_ATTENTE, paiement EN_ATTENTE " +
      "(jamais « payé » : le client règle par Wave / Orange Money en rappelant la référence, l'admin confirme via PUT /api/db/orders/:id). " +
      "Avec session : userId = sub → visible dans GET /api/orders et GET /api/client/orders (domaine d). Sans session : guest = true.",
    status: "done",
    owner: B,
  },
  {
    id: "orders.mine",
    method: "GET",
    path: "/api/orders",
    auth: "user",
    response: "{ count: number, orders: ShopOrderDTO[] } (plus récentes d'abord)",
    errors: [E401],
    notes:
      "Commandes dont userId = sub (toutes lignes, tous vendeurs). ADMIN : toutes. Même forme que GET /api/client/orders.",
    status: "done",
    owner: B,
  },
  {
    id: "orders.one",
    method: "GET",
    path: "/api/orders/:id",
    auth: "user",
    response: "{ order: ShopOrderDTO }",
    errors: [
      E401,
      { status: 404, when: "Commande introuvable ou d'un autre client (pas de distinction, pour ne rien révéler)" },
    ],
    status: "done",
    owner: B,
  },
  {
    id: "orders.legacyCreate",
    method: "POST",
    path: "/api/db/orders",
    auth: "user",
    request:
      "OrderDTO hérité { id?, items: CartItemDTO[], paymentMethod, shippingAddress, region } — converti en CheckoutRequestDTO (mêmes règles).",
    response:
      "201 { order: ShopOrderDTO } — ou 200 { order, duplicate: true } si `id` existe déjà pour ce client (idempotent)",
    errors: [
      E400_FIELDS,
      E401,
      { status: 404, when: "Produit introuvable" },
      { status: 409, when: "id déjà utilisé par un autre compte, ou stock insuffisant" },
    ],
    notes: "Compatibilité (store.placeOrder). Les nouveaux écrans utilisent POST /api/checkout/process.",
    status: "done",
    owner: B,
  },
  {
    id: "orders.adminList",
    method: "GET",
    path: "/api/db/orders",
    auth: ["ADMIN"],
    response: "{ count: number, orders: ShopOrderDTO[] } (plus récentes d'abord)",
    errors: [E401, E403_ROLE],
    status: "done",
    owner: B,
  },
  {
    id: "orders.adminUpdate",
    method: "PUT",
    path: "/api/db/orders/:id",
    auth: ["ADMIN"],
    request:
      "AdminOrderUpdateDTO { status?: EN_ATTENTE|EN_PREPARATION|EXPEDIEE|LIVREE|ANNULEE, paymentStatus?: EN_ATTENTE|SUCCES|ECHEC } (au moins un)",
    response: "{ order: ShopOrderDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE, { status: 404, when: "Commande introuvable" }],
    notes:
      "Confirmation du paiement Wave / Orange Money (paymentStatus SUCCES) ; ANNULEE restitue le stock. Journalisé.",
    status: "done",
    owner: B,
  },

  /* ---------------- Catalogue : écritures admin ---------------- */
  {
    id: "products.adminCreate",
    method: "POST",
    path: "/api/db/products",
    auth: ["ADMIN"],
    request: `ProductInputDTO (name, category, priceFCFA, stock obligatoires ; mainMediaUrl facultatif ; featured ; status PUBLIE|BROUILLON|SUSPENDU). ${PRODUCT_RULES}`,
    response: "201 { product: VendorProductDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE],
    notes: 'Produit officiel : vendorId = "sat-official", vendorName = "SEN AURA TECH".',
    status: "done",
    owner: B,
  },
  {
    id: "products.adminUpdate",
    method: "PUT",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    request: `ProductInputDTO partiel. ${PRODUCT_RULES}`,
    response: "{ product: VendorProductDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE, { status: 404, when: "Produit introuvable" }],
    notes:
      "L'admin peut modifier tout produit (y compris d'un vendeur) et le SUSPENDRE (masqué de la boutique, non modifiable par le vendeur).",
    status: "done",
    owner: B,
  },
  {
    id: "products.adminDelete",
    method: "DELETE",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    response: "{ id }",
    errors: [E401, E403_ROLE, { status: 404, when: "Produit introuvable" }],
    status: "done",
    owner: B,
  },

  /* ---------------- Marketplace : réservations ---------------- */
  {
    id: "marketplace.book",
    method: "POST",
    path: "/api/marketplace/book",
    auth: "user",
    request:
      "BookingRequestDTO { proId (A-Z a-z 0-9 _ -, ≤ 80), date AAAA-MM-JJ (aujourd'hui ou après), time HH:MM entre 07:00 et 20:00, address 5–200, description? ≤ 1000 }",
    response: "201 { booking: MarketplaceBookingDTO, bookingId }",
    errors: [
      E400_FIELDS,
      E401,
      { status: 403, when: "Lecture seule, ou réservation de sa propre fiche" },
      { status: 404, when: "Professionnel introuvable" },
      { status: 409, when: "Professionnel indisponible, ou même créneau déjà demandé par ce client" },
    ],
    notes:
      "Client = utilisateur du jeton (nom, téléphone relus côté serveur) ; proName / proCategory / region / estimatedFCFA (= taux horaire × 2) relus depuis la fiche. " +
      "Statut EN_ATTENTE (confirmation par le pro). Visible du client (GET /api/client/bookings, GET /api/marketplace/bookings) et du pro (GET /api/pro/bookings).",
    status: "done",
    owner: B,
  },
  {
    id: "marketplace.myBookings",
    method: "GET",
    path: "/api/marketplace/bookings",
    auth: "user",
    response:
      '{ bookings: MyBookingDTO[] } — `as: "CLIENT"` (clientId = sub) ou `as: "PRO"` (fiche du pro rattachée à sub)',
    errors: [E401],
    status: "done",
    owner: B,
  },
  {
    id: "bookings.legacyCreate",
    method: "POST",
    path: "/api/db/bookings",
    auth: "user",
    request:
      "BookingDTO hérité { id?, proId, date, time, address, description? } — mêmes règles que POST /api/marketplace/book",
    response: "201 { booking } — ou 200 { booking, duplicate: true } si `id` existe déjà pour ce client (idempotent)",
    errors: [
      E400_FIELDS,
      E401,
      { status: 404, when: "Professionnel introuvable" },
      { status: 409, when: "id déjà utilisé par un autre compte" },
    ],
    notes: "Compatibilité (store.addBooking). Les nouveaux écrans utilisent POST /api/marketplace/book.",
    status: "done",
    owner: B,
  },
  {
    id: "bookings.adminList",
    method: "GET",
    path: "/api/db/bookings",
    auth: ["ADMIN"],
    response: "{ count: number, bookings: MarketplaceBookingDTO[] } (plus récentes d'abord)",
    errors: [E401, E403_ROLE],
    status: "done",
    owner: B,
  },
];
