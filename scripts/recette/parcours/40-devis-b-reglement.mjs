/**
 * Parcours « devis : argent et documents » (suite de 40-devis-a) : règlement du devis accepté (paiement attendu DEVIS
 * créé par l'événement DevisAccepte, initié par le client comme PaymentStep, confirmé par l'admin) → devis PAYE ;
 * facture émise par le client avec le barème fiscal en vigueur (totaux recalculés, client imposé), relue, listée dans
 * « Mes documents », vérifiable publiquement par son numéro (sans donnée personnelle).
 */
const pause = () => new Promise((r) => setTimeout(r, 1500));
async function patienter(fn, bon, essais = 10) {
  let r;
  for (let i = 0; i < essais; i++) {
    r = await fn();
    if (bon(r)) return r;
    await pause();
  }
  return r;
}
const detail = (r) => `${r?.status} ${r?.error ?? ""}`;

export default async function ({ jiti, call, login, deconnecter, check, etat }) {
  const { quotesApi } = await jiti.import("@/services/api/endpoints/quotes.ts");
  const { documentsApi } = await jiti.import("@/services/api/endpoints/documents.ts");
  const { baremesApi } = await jiti.import("@/services/api/endpoints/baremes.ts");
  const { paymentsApi } = await jiti.import("@/services/api/endpoints/payments.ts");
  if (!etat.devis?.accepte) throw new Error("lancer avec le filtre 40-devis (le devis accepté vient de 40-devis-a)");
  const { client, accepte: id } = etat.devis;
  await login(client);
  // 5. Règlement : paiement attendu DEVIS (DevisAccepte → paiements), initié par le client, confirmé par l'admin
  const moyens = await paymentsApi.methods();
  const moyen = moyens.data?.methods?.[0];
  etat.devis.moyen = moyen?.operator;
  if (!moyen) console.log("  info  aucun moyen de paiement activé : règlement du devis non joué");
  else {
    const init = await patienter(
      () => paymentsApi.initiate({ purpose: "QUOTE", reference: id, method: moyen.operator }),
      (r) => r.status !== 404,
    );
    const paiement = init.data?.payment;
    check(
      init.ok && paiement?.amountFCFA === 650000 && paiement?.status === "EN_ATTENTE",
      `client : paiement du devis initié (${moyen.operator}, 650 000 FCFA)`,
      detail(init),
    );
    await login("ADMIN");
    const conf =
      paiement &&
      (await paymentsApi.confirm(paiement.id, {
        operatorReference: `RECETTE-${id}`,
        note: "Recette : encaissement déclaré",
      }));
    check(conf?.ok && conf.data?.payment?.status === "CONFIRME", "admin : paiement du devis confirmé", detail(conf));
    await login(client);
    const regle = await patienter(
      () => quotesApi.list(),
      (r) => r.data?.quotes?.find((q) => q.id === id)?.paymentStatus === "PAYE",
    );
    check(
      regle.data?.quotes?.find((q) => q.id === id)?.paymentStatus === "PAYE",
      "client : devis réglé (paymentStatus PAYE)",
      detail(regle),
    );
  }

  // 6. Facture avec le barème fiscal en vigueur, puis vérification publique
  await login("ADMIN");
  const baremes = await baremesApi.fiscal.list();
  const bareme = baremes.data?.items?.find((b) => b.current) ?? baremes.data?.items?.[0];
  check(baremes.ok && !!bareme, "admin : barème fiscal en vigueur lu", detail(baremes));
  await login(client);
  const facture = await documentsApi.generateInvoice({
    items: [
      { description: "Recette Conception graphique", quantity: 1, unitPriceFCFA: 250000, totalFCFA: 250000 },
      { description: "Recette Développement des pages", quantity: 5, unitPriceFCFA: 80000, totalFCFA: 1 },
    ],
    clientName: "Nom Imposé Ignoré",
    paymentMethod: moyen?.operator === "orange_money" ? "ORANGE_MONEY" : "WAVE",
    documentType: "Facture",
    includeVAT: true,
    sourceId: id,
  });
  const inv = facture.data?.invoice;
  const tva = Math.round((650000 * (bareme?.vatRate ?? 18)) / 100);
  check(
    facture.status === 201 &&
      /^FAC-\d{4}-\d{4,}$/.test(inv?.invoiceNumber ?? "") &&
      inv?.paymentStatus === "EN_ATTENTE",
    "client : facture émise (201, FAC-AAAA-NNNN, EN_ATTENTE)",
    detail(facture),
  );
  check(
    inv?.subtotalFCFA === 650000 &&
      inv?.vatRate === bareme?.vatRate &&
      inv?.vatFCFA === tva &&
      inv?.totalFCFA === 650000 + tva,
    `facture : totaux recalculés avec le barème (TVA ${bareme?.vatRate} %)`,
    JSON.stringify({ s: inv?.subtotalFCFA, r: inv?.vatRate, v: inv?.vatFCFA, t: inv?.totalFCFA }),
  );
  check(
    inv?.clientInfo?.name === "Recette Client Devis",
    "facture : client imposé = compte de la session",
    inv?.clientInfo?.name,
  );
  etat.devis.facture = inv?.invoiceNumber;
  if (inv) {
    const lue = await documentsApi.invoice(inv.invoiceNumber);
    check(lue.ok && lue.data?.invoice?.totalFCFA === inv.totalFCFA, "client : relit sa facture", detail(lue));
    const listee = await patienter(
      () => documentsApi.mine("invoice"),
      (r) => r.data?.documents?.some((d) => d.documentId === inv.invoiceNumber),
    );
    check(
      listee.data?.documents?.some((d) => d.documentId === inv.invoiceNumber),
      "client : facture dans « Mes documents »",
      detail(listee),
    );
    deconnecter();
    const verif = await documentsApi.verifyInvoice(inv.invoiceNumber);
    const v = verif.data?.verification;
    check(
      verif.ok && v?.valid === true && v?.totalFCFA === inv.totalFCFA && v?.clientName !== "Recette Client Devis",
      "visiteur : vérification publique (authentique, nom abrégé)",
      `${detail(verif)} ${JSON.stringify(v)}`,
    );
    const brut = await call("GET", `/api/v1/documents/factures/${inv.invoiceNumber}/verification`);
    check(
      !JSON.stringify(brut.data).includes(client.phone.slice(-6)),
      "vérification publique : aucun téléphone",
      JSON.stringify(brut.data),
    );
    const inconnue = await documentsApi.verifyInvoice("FAC-2026-999999");
    check(
      inconnue.status === 404 && inconnue.error === "Facture introuvable.",
      "vérification d'un numéro inconnu → 404",
      detail(inconnue),
    );
  }
}
