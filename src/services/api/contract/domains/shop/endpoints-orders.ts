/** Contrat API, domaine b : panier et commandes. */
import type { EndpointSpec } from "../../endpoints";
import { B, E400_FIELDS, E401, E403_ROLE } from "./endpoint-common";

export const SHOP_ORDERS_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Panier / commandes ---------------- */
  {
    id: "checkout.process",
    method: "POST",
    path: "/api/checkout/process",
    auth: "public",
    request:
      "CheckoutRequestDTO { items: [{ productId (A-Z a-z 0-9 _ -, ≤ 80), quantity 1–99 }] (1–50 lignes), paymentMethod: wave | orange_money, " +
      "customer: { fullName? (lettres, 2–80), phone? (sénégalais), address 3–200, region? ≤ 60 }, channel?: PANIER | EXPRESS, " +
      "referrerCode? (matricule du parrain mémorisé depuis un lien ?amb= ; rogné, majuscules, 5–30 A-Z 0-9 - ; mal formé = ignoré sans erreur) }. " +
      "Sans session : fullName et phone obligatoires (commande invité).",
    response:
      '201 CheckoutResponseDTO { order: ShopOrderDTO, payment: { method, status: "EN_ATTENTE", amountFCFA, reference }, referrerAccepted?, claimToken? }' +
      " — claimToken : commande sans session seulement, jeton (24 h, rendu une seule fois) pour la rattacher au compte (nouveau.commerce.commandes.rattacher)",
    errors: [
      E400_FIELDS,
      { status: 403, when: "Jeton « Voir comme » (lecture seule)" },
      { status: 404, when: 'Produit introuvable ou non publié (fieldErrors["items.N.productId"])' },
      { status: 409, when: "Stock insuffisant, ou boutique du vendeur fermée" },
      {
        status: 422,
        when: "Moyen de paiement désactivé par l'admin (« Ce moyen de paiement n'est pas disponible pour le moment. Choisissez-en un autre. ») : rien n'est enregistré, le panier est conservé",
      },
    ],
    notes:
      "Parrainage : referrerCode retenu seulement s'il désigne un ambassadeur actif qui n'est pas le client (referrerAccepted: true) ; " +
      "sinon ignoré sans erreur (referrerAccepted: false) — un code invalide ne bloque jamais l'achat. " +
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
      "Commandes dont userId = sub (toutes lignes, tous vendeurs). ADMIN : toutes. Même forme que GET /api/client/orders. " +
      "Chaque commande porte cancelledAt / cancelReason (CLIENT | VENDEUR | ADMIN | EXPIREE) / cancelComment et canCancel. " +
      "Une commande EN_ATTENTE non payée 72 h après sa création passe ANNULEE (cancelReason EXPIREE, stock restitué).",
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
];
