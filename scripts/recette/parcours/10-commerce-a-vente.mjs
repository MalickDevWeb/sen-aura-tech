/**
 * Parcours « commerce » (1/2) : un vendeur publie un produit → visible dans la boutique publique → un client commande
 * (clé d'idempotence posée par le transport, comme l'interface) → moyens de paiement → le client lance le paiement
 * (mode manuel) → l'admin le confirme dans « Paiements » → la commande devient payée dans commerce → le vendeur ne
 * voit que ses lignes et la mène jusqu'à la livraison → stock, facture, statistiques ; isolement des autres comptes.
 * Uniquement par les fonctions que l'interface appelle (vendorApi, shopApi, checkoutApi, paymentsApi…).
 */
import { randomInt } from "node:crypto";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const attendre = () => new Promise((r) => setTimeout(r, 1500));
/** Rejoue `fn` (10 essais, 1,5 s) tant que `bon(résultat)` est faux : effets asynchrones (outbox). */
async function reessayer(fn, bon, essais = 10) {
  let r;
  for (let i = 0; i < essais; i++) {
    r = await fn();
    if (bon(r)) return r;
    await attendre();
  }
  return r;
}
const msg = (r) => `${r?.status} ${r?.error ?? ""}`;

export default async function ({ jiti, check, login, deconnecter, nouveauCompte, etat }) {
  const { vendorApi } = await jiti.import("@/services/api/endpoints/vendor.ts");
  const { shopApi } = await jiti.import("@/services/api/endpoints/shop.ts");
  const { checkoutApi } = await jiti.import("@/services/api/endpoints/checkout.ts");
  const { paymentsApi } = await jiti.import("@/services/api/endpoints/payments.ts");
  const { clientApi } = await jiti.import("@/services/api/endpoints/client.ts");
  const { documentsApi } = await jiti.import("@/services/api/endpoints/documents.ts");
  const { ordersApi } = await jiti.import("@/services/api/endpoints/orders.ts");

  const vendeur = await nouveauCompte("VENDEUR", "Recette Vendeur Commerce");
  const vendeur2 = await nouveauCompte("VENDEUR", "Recette Vendeur Commerce Deux");
  const client = await nouveauCompte("CLIENT", "Recette Client Commerce");
  const client2 = await nouveauCompte("CLIENT", "Recette Client Commerce Deux");
  const c = (etat.commerce = { vendeur, vendeur2, client, client2 });

  /* ---------- Vendeur : fiche boutique, puis publication ---------- */
  await login(vendeur);
  const fiche = await reessayer(
    () => vendorApi.getProfile(),
    (r) => r.ok && r.data?.profile,
  );
  check(fiche.ok && fiche.data?.profile, "fiche boutique créée à la validation du profil VENDEUR", msg(fiche));
  const boutique = await vendorApi.saveProfile({ shopName: "Recette Boutique Une", region: "Dakar", isOpen: true });
  check(
    boutique.ok && boutique.data?.profile?.shopName === "Recette Boutique Une",
    "enregistrer sa boutique",
    msg(boutique),
  );

  const produitIn = {
    name: "Recette Casque Audio",
    category: "Électronique",
    priceFCFA: 12500,
    stock: 5,
    mainMediaUrl: PNG,
    mediaType: "image",
    description: "Produit de recette.",
    status: "PUBLIE",
  };
  const cree = await reessayer(
    () => vendorApi.createProduct(produitIn),
    (r) => r.status !== 403,
  );
  const produit = cree.data?.product;
  check(cree.ok && produit?.id, "publier un produit (201)", msg(cree));
  if (!produit?.id) return;
  c.produit = produit;
  check(
    produit.vendorId === vendeur.id && produit.vendorName === "Recette Boutique Une",
    "produit : vendorId = vendeur, vendorName = sa boutique",
    `${produit.vendorId} / ${produit.vendorName}`,
  );
  c.media = produit.mainMediaUrl;
  const brouillon = await vendorApi.createProduct({ ...produitIn, name: "Recette Brouillon", status: "BROUILLON" });
  check(brouillon.ok && brouillon.data?.product?.status === "BROUILLON", "enregistrer un brouillon", msg(brouillon));
  c.brouillon = brouillon.data?.product;

  /* ---------- Boutique publique (déconnecté) ---------- */
  deconnecter();
  const catalogue = await shopApi.listProducts();
  const visible = catalogue.data?.products?.find((p) => p.id === produit.id);
  check(
    visible && visible.priceFCFA === 12500 && visible.vendorName === "Recette Boutique Une",
    "produit publié visible dans la boutique publique",
    msg(catalogue),
  );
  check(!catalogue.data?.products?.some((p) => p.id === c.brouillon?.id), "brouillon absent de la boutique publique");

  const moyens = await paymentsApi.methods();
  const actifs = moyens.data?.methods ?? [];
  check(moyens.ok, "moyens de paiement publics", msg(moyens));
  const moyen = actifs[0]?.operator ?? "wave";
  c.moyen = moyen;
  c.moyensActifs = actifs.map((m) => m.operator);
  console.log(
    `    (moyens actifs : ${c.moyensActifs.join(", ") || "aucun"} ; modes : ${actifs.map((m) => m.mode).join(", ")})`,
  );

  /* ---------- Client : commande (panier) ---------- */
  await login(client);
  const panier = {
    items: [{ productId: produit.id, quantity: 2 }],
    paymentMethod: moyen,
    channel: "PANIER",
    customer: { address: "Recette, rue 10, Plateau", region: "Dakar" },
  };
  const cmd = await checkoutApi.process(panier);
  const commande = cmd.data?.order;
  check(cmd.status === 201 && commande?.id, "passer commande (201)", msg(cmd));
  if (!commande?.id) return;
  c.commande = commande;
  check(
    commande.totalFCFA === 25000 && commande.status === "EN_ATTENTE" && commande.paymentStatus === "EN_ATTENTE",
    "commande : total 25 000, EN_ATTENTE, paiement EN_ATTENTE",
    `${commande.totalFCFA} ${commande.status} ${commande.paymentStatus}`,
  );
  check(cmd.data.payment.amountFCFA === 25000 && cmd.data.payment.reference, "paiement attendu : montant et référence");
  check(
    commande.userId === client.id && commande.items[0]?.product?.vendorId === vendeur.id,
    "commande rattachée au client, ligne au vendeur",
    `${commande.userId} ${commande.items[0]?.product?.vendorId}`,
  );
  const rejeu = await checkoutApi.process(panier); // même corps, même session : même clé d'idempotence
  check(
    rejeu.ok && rejeu.data?.order?.id === commande.id,
    "double envoi : même commande (idempotence)",
    `${rejeu.data?.order?.id}`,
  );
  const mes = await shopApi.myOrders();
  check(
    mes.data?.orders?.filter((o) => o.id === commande.id).length === 1,
    "« mes commandes » : une seule commande",
    msg(mes),
  );

  /* ---------- Paiement : lancé par le client, confirmé par l'admin ---------- */
  const init = await reessayer(
    () => paymentsApi.initiate({ purpose: "ORDER", reference: commande.id, method: moyen }),
    (r) => r.status !== 404 && r.status !== 503,
  );
  const paiement = init.data?.payment;
  check(
    init.ok && paiement?.amountFCFA === 25000 && paiement?.status === "EN_ATTENTE",
    "client : lancer le paiement de la commande (montant du serveur)",
    msg(init),
  );
  check(
    init.data?.next?.mode === "manual" || init.data?.next?.mode === "redirect",
    "étape suivante du paiement",
    init.data?.next?.mode,
  );
  if (!paiement?.id) return;
  c.paiement = paiement;

  await login(client2);
  const autrePaie = await paymentsApi.get(paiement.id);
  check(autrePaie.status === 404, "autre client : paiement introuvable (404)", msg(autrePaie));
  const autreCmd = await shopApi.getOrder(commande.id);
  check(
    autreCmd.status === 404 && autreCmd.error === "Commande introuvable.",
    "autre client : commande introuvable (404)",
    msg(autreCmd),
  );
  const autreAnnul = await ordersApi.cancel(commande.id, { reason: "Recette" });
  check(autreAnnul.status === 404, "autre client : annuler la commande d'un autre → 404", msg(autreAnnul));

  await login("ADMIN");
  const conf = await paymentsApi.confirm(paiement.id, {
    operatorReference: `RECETTE-${randomInt(1e8, 1e9)}`,
    note: "Recette commerce",
  });
  check(conf.ok && conf.data?.payment?.status === "CONFIRME", "admin : confirmer le paiement (CONFIRME)", msg(conf));

  await login(client);
  const payee = await reessayer(
    () => shopApi.getOrder(commande.id),
    (r) => r.data?.order?.paymentStatus === "SUCCES",
  );
  check(
    payee.data?.order?.paymentStatus === "SUCCES",
    "commerce : commande payée après confirmation (PaiementConfirme)",
    `${payee.data?.order?.paymentStatus}`,
  );

  /* ---------- Vendeur : ses lignes, statuts jusqu'à la livraison ---------- */
  await login(vendeur);
  const recues = await vendorApi.listOrders();
  const vue = recues.data?.orders?.find((o) => o.id === commande.id);
  check(
    vue && vue.vendorSubtotalFCFA === 25000 && vue.items.length === 1 && vue.isShared === false && vue.canUpdateStatus,
    "vendeur : voit la commande (ses lignes, sous-total, modifiable)",
    msg(recues),
  );
  const stock = (await vendorApi.listProducts()).data?.products?.find((p) => p.id === produit.id)?.stock;
  check(stock === 3, "stock décrémenté (5 → 3)", stock);
  for (const s of ["EN_PREPARATION", "EXPEDIEE"]) {
    const r = await vendorApi.updateOrderStatus(commande.id, s);
    check(r.ok && r.data?.order?.status === s, `vendeur : statut ${s}`, msg(r));
  }
  const annulExp = await vendorApi.updateOrderStatus(commande.id, "ANNULEE");
  check(
    annulExp.status === 409 && annulExp.error === "Une commande déjà expédiée ne peut plus être annulée.",
    "annuler après expédition → 409",
    msg(annulExp),
  );
  const livree = await vendorApi.updateOrderStatus(commande.id, "LIVREE");
  check(
    livree.ok && livree.data?.order?.status === "LIVREE" && livree.data.order.canUpdateStatus === false,
    "vendeur : statut LIVREE (plus modifiable)",
    msg(livree),
  );
  const apres = await vendorApi.updateOrderStatus(commande.id, "EN_PREPARATION");
  check(
    apres.status === 409 && /déjà livrée/.test(apres.error ?? ""),
    "commande livrée : statut figé (409)",
    msg(apres),
  );
  const ventes = (await vendorApi.listOrders()).data?.orders?.filter((o) => o.status !== "ANNULEE") ?? [];
  const ca = ventes.reduce((s, o) => s + o.vendorSubtotalFCFA, 0);
  check(
    ventes.length === 1 && ca === 25000,
    "statistiques vendeur : 1 commande, 25 000 FCFA",
    `${ventes.length} / ${ca}`,
  );

  /* ---------- Second vendeur : rien à voir ---------- */
  await login(vendeur2);
  const v2 = await vendorApi.listOrders();
  check(
    v2.ok && !v2.data?.orders?.some((o) => o.id === commande.id),
    "second vendeur : ne voit pas la commande",
    msg(v2),
  );
  const v2s = await vendorApi.updateOrderStatus(commande.id, "EN_PREPARATION");
  check(
    v2s.status === 404 && v2s.error === "Commande introuvable.",
    "second vendeur : changer son statut → 404",
    msg(v2s),
  );
  const v2p = await vendorApi.updateProduct(produit.id, { stock: 99 });
  check(v2p.status === 404 || v2p.status === 403, "second vendeur : modifier le produit d'un autre refusé", msg(v2p));

  /* ---------- Client : facture, espace client ---------- */
  await login(client);
  const docs = await reessayer(
    () => documentsApi.mine(),
    (r) => r.data?.documents?.some((d) => d.sourceId === commande.id),
  );
  const facture = docs.data?.documents?.find((d) => d.sourceId === commande.id);
  check(
    facture?.documentType === "invoice" && facture.totalFCFA === 25000,
    "facture de la commande dans « Mes documents »",
    `${msg(docs)} ${JSON.stringify(docs.data?.documents?.map((d) => d.sourceId))}`,
  );
  if (facture) {
    const f = await documentsApi.invoice(facture.documentId);
    check(
      f.ok && f.data?.invoice?.paymentStatus === "PAYEE",
      "facture : détail, statut PAYEE",
      `${msg(f)} ${f.data?.invoice?.paymentStatus}`,
    );
    c.facture = facture.documentId;
  }
  const espace = await clientApi.orders();
  check(
    espace.data?.orders?.find((o) => o.id === commande.id)?.status === "LIVREE",
    "espace client : commande LIVREE",
    msg(espace),
  );
  const stats = await reessayer(
    () => clientApi.stats(),
    (r) => r.data?.stats?.totalPaidFCFA === 25000,
  );
  const st = stats.data?.stats;
  check(
    st?.orders === 1 && st?.ordersInProgress === 0 && st?.totalPaidFCFA === 25000,
    "statistiques client : 1 commande, 0 en cours, 25 000 payés",
    JSON.stringify(st),
  );
}
