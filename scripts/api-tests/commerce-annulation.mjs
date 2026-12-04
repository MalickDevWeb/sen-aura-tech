/**
 * Commerce (routes v1) : annulation d'une commande par le client (M17), expiration des commandes impayées, motif
 * d'annulation (client, vendeur), moyen de paiement désactivé (422 sans rien enregistrer), facture officielle retrouvée
 * par sa commande, note publique du vendeur (M23) et client au compte supprimé vu par le vendeur.
 */
export default async function ({ call, login, check, jiti }) {
  console.log("Commerce : annulation, expiration, moyen indisponible");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  const { paymentsDb } = await jiti.import("@/services/api/transport/mock/handlers/payments/state.ts");
  const { ordersApi } = await jiti.import("@/services/api/endpoints/orders.ts");
  const logout = () => {
    setAuthToken(null);
    writeSessionCookie(null);
  };
  const cancelPath = (id) => `/api/v1/commerce/commandes/${id}/annulation`;
  const stockOf = (id) => db().products.find((p) => p.id === id)?.stock;
  const order = (items, paymentMethod = "wave") =>
    call("POST", "/api/checkout/process", { items, paymentMethod, customer: { address: "Rue 10, Médina, Dakar" } });

  await login("771000001", "4826"); // client (PIN modifié plus haut dans test-mock-api.mjs)

  /* ---------- Espace client : champs d'annulation ---------- */
  const mine = await call("GET", "/api/client/orders");
  const byId = (id) => mine.data?.orders.find((o) => o.id === id);
  check(
    byId("CMD-2026-0006")?.status === "ANNULEE" && byId("CMD-2026-0006")?.cancelReason === "EXPIREE",
    "commande impayée de démo : annulée faute de paiement (EXPIREE)",
    JSON.stringify(byId("CMD-2026-0006")),
  );
  check(byId("CMD-2026-0002")?.canCancel === true, "commande en attente non payée : canCancel");
  check(byId("CMD-2026-0005")?.canCancel === false, "commande payée : pas d'annulation par le client");

  /* ---------- Annulation par le client ---------- */
  const before = stockOf("PROD-ST-002");
  const created = await order([{ productId: "PROD-ST-002", quantity: 2 }]);
  const id = created.data?.order?.id;
  check(created.ok && stockOf("PROD-ST-002") === before - 2, "commande passée : stock retiré", created.error);
  const tooLong = await call("POST", cancelPath(id), { reason: "x".repeat(501) });
  check(
    tooLong.status === 400 && !!tooLong.data?.fieldErrors?.reason,
    "motif trop long : 400 + fieldErrors",
    `${tooLong.status}`,
  );
  const cancelled = await ordersApi.cancel(id, { reason: "Commande passée en double." });
  const o = cancelled.data?.order;
  check(
    cancelled.ok && o.status === "ANNULEE" && o.cancelReason === "CLIENT" && o.canCancel === false && !!o.cancelledAt,
    "annulation : ANNULEE, motif CLIENT, date (passé par le mappeur)",
    cancelled.error,
  );
  check(o?.cancelComment === "Commande passée en double.", "motif libre du client conservé", o?.cancelComment);
  check(stockOf("PROD-ST-002") === before, "stock restitué une fois", `${stockOf("PROD-ST-002")} / ${before}`);
  const again = await call("POST", cancelPath(id), {});
  check(
    again.status === 409 &&
      again.error === "Cette commande est déjà en préparation ou close : contactez SEN AURA TECH pour l'annuler.",
    "déjà annulée : 409",
    `${again.status} ${again.error}`,
  );
  check(stockOf("PROD-ST-002") === before, "stock pas restitué deux fois");
  const paid = await call("POST", cancelPath("CMD-2026-0005"), {});
  check(
    paid.status === 409 &&
      paid.error === "Cette commande est déjà payée : contactez SEN AURA TECH pour l'annuler et être remboursé.",
    "commande payée : 409 (remboursement par l'équipe)",
    `${paid.status} ${paid.error}`,
  );
  const other = await call("POST", cancelPath("CMD-2026-0004"), {});
  check(
    other.status === 404 && other.error === "Commande introuvable.",
    "commande d'un autre client : 404",
    `${other.status}`,
  );
  check((await call("POST", cancelPath("CMD-2099-0001"), {})).status === 404, "commande inconnue : 404");

  /* ---------- Expiration (72 h sans paiement) ---------- */
  const stale = await order([{ productId: "PROD-ST-001", quantity: 1 }]);
  const staleStock = stockOf("PROD-ST-001");
  const stored = db().orders.find((x) => x.id === stale.data?.order?.id);
  stored.createdAt = new Date(Date.now() - 73 * 3_600_000).toISOString();
  const expired = await call("GET", `/api/orders/${stored.id}`);
  check(
    expired.data?.order?.status === "ANNULEE" && expired.data.order.cancelReason === "EXPIREE",
    "impayée après 72 h : ANNULEE, motif EXPIREE",
    JSON.stringify(expired.data?.order?.cancelReason),
  );
  check(stockOf("PROD-ST-001") === staleStock + 1, "expiration : stock restitué");

  /* ---------- Moyen de paiement désactivé ---------- */
  const methods = paymentsDb(db()).paymentMethods;
  methods.orange_money.enabled = false;
  const stockOm = stockOf("PROD-ST-003");
  const count = db().orders.length;
  const refused = await order([{ productId: "PROD-ST-003", quantity: 1 }], "orange_money");
  check(
    refused.status === 422 &&
      refused.error === "Ce moyen de paiement n'est pas disponible pour le moment. Choisissez-en un autre." &&
      !!refused.data?.fieldErrors?.paymentMethod,
    "moyen désactivé : 422 « moyen indisponible »",
    `${refused.status} ${refused.error}`,
  );
  check(db().orders.length === count && stockOf("PROD-ST-003") === stockOm, "422 : rien n'est enregistré");
  const otherMethod = await order([{ productId: "PROD-ST-003", quantity: 1 }], "wave");
  check(otherMethod.status === 201, "même panier avec un autre moyen : accepté", otherMethod.error);
  methods.orange_money.enabled = true;

  /* ---------- Facture officielle retrouvée par sa commande ---------- */
  const docs = await call("GET", "/api/v1/documents/documents?type=invoice");
  const sources = (docs.data?.documents || []).map((d) => d.sourceId);
  check(
    sources.includes("CMD-2026-0001"),
    "facture de la commande payée : sourceId = numéro de commande",
    sources.join(),
  );
  check(!sources.includes("CMD-2026-0002"), "commande non payée : aucune facture émise");

  /* ---------- Vendeur : annulation, compte supprimé, note publique ---------- */
  const own = await order([{ productId: "PROD-ST-001", quantity: 1 }]);
  await login("771000003", "3333");
  const byVendor = await call("PUT", `/api/vendor/orders/${own.data?.order?.id}/status`, { status: "ANNULEE" });
  check(byVendor.ok, "le vendeur annule sa commande", byVendor.error);
  check(db().orders.find((x) => x.id === own.data?.order?.id)?.cancelReason === "VENDEUR", "motif VENDEUR enregistré");
  const vendorOrders = await call("GET", "/api/vendor/orders");
  const ghost = vendorOrders.data?.orders.find((x) => x.id === "CMD-2026-0007");
  check(
    ghost?.userName === "Compte supprimé" && !ghost.customerPhone,
    "client au compte supprimé : « Compte supprimé », sans téléphone",
    JSON.stringify(ghost && { userName: ghost.userName, phone: ghost.customerPhone }),
  );
  const profile = await call("GET", "/api/vendor/profile");
  check(
    profile.data?.profile?.reviewsCount >= 1 && profile.data.profile.rating > 0 && profile.data.profile.rating <= 5,
    "fiche boutique : note publique et nombre d'avis",
    JSON.stringify(profile.data?.profile && { r: profile.data.profile.rating, n: profile.data.profile.reviewsCount }),
  );

  logout();
  check((await call("POST", cancelPath("CMD-2026-0002"), {})).status === 401, "annulation sans session : 401");
}
