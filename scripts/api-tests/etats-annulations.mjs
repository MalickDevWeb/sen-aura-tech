/**
 * Machines à états (bloc `etats:` des specs) appliquées par le faux serveur :
 *  - paiements : l'admin annule un paiement resté sans suite (EN_ATTENTE / ECHOUE → ANNULE, motif) ; 409 s'il est confirmé ;
 *  - documents : l'admin annule une facture jamais payée (EN_ATTENTE → ANNULEE, motif) ; 409 si elle est payée ;
 *    la vérification publique la montre annulée ;
 *  - identité : un profil supprimé (archivé) ne se réactive plus par l'admin (409 ProfilArchive) ; seul le titulaire
 *    le redemande (→ PENDING, même profil).
 * Données propres à la suite (paiements, factures et compte neufs) : aucune autre suite n'est touchée.
 */
const P = "/api/v1/paiements/paiements";
const REASON_REQUIRED = "Indiquez le motif de l'annulation (5 caractères minimum).";

export default async function ({ call, request, login, check, jiti }) {
  console.log("États : annulations (paiement, facture) et profil archivé");
  const { db, hashPin } = await jiti.import("@/services/api/transport/mock/db.ts");
  const { paymentsDb } = await jiti.import("@/services/api/transport/mock/handlers/payments/state.ts");

  /* ---------- Paiement resté sans suite ---------- */
  const now = new Date().toISOString();
  const payment = (id, status) => ({
    id,
    reference: `PAY-2026-${id.slice(-4)}`,
    purpose: "ORDER",
    objectReference: `CMD-ETAT-${id.slice(-4)}`,
    payerName: "Client Test",
    amountFCFA: 15_000,
    status,
    refundedFCFA: 0,
    refundRequired: false,
    refunds: [],
    initiations: [],
    createdAt: now,
    updatedAt: now,
  });
  paymentsDb(db()).payments.push(payment("pay-etat-9101", "EN_ATTENTE"), payment("pay-etat-9102", "CONFIRME"));

  await login("771000002", "2222");
  const pro = await request("POST", `${P}/pay-etat-9101/annulation`, { body: { reason: "Commande abandonnée." } });
  check(pro.status === 403, "paiement : annulation réservée à l'admin (403)", `${pro.status}`);

  await login("771000009", "9999");
  const noReason = await request("POST", `${P}/pay-etat-9101/annulation`, { body: { reason: "x" } });
  check(noReason.status === 400 && noReason.error === REASON_REQUIRED, "paiement : motif obligatoire (400)");
  const cancelled = await request("POST", `${P}/pay-etat-9101/annulation`, {
    body: { reason: "Commande abandonnée." },
  });
  check(cancelled.ok && cancelled.data?.payment?.status === "ANNULE", "paiement en attente → annulé", cancelled.error);
  const again = await request("POST", `${P}/pay-etat-9101/annulation`, { body: { reason: "Deuxième essai." } });
  check(again.ok && again.data?.payment?.status === "ANNULE", "paiement déjà annulé : même réponse (idempotent)");
  const confirm = await request("POST", `${P}/pay-etat-9101/confirmation`, { body: {} });
  check(confirm.status === 409, "paiement annulé : plus confirmable (409)", `${confirm.status}`);
  const paid = await request("POST", `${P}/pay-etat-9102/annulation`, { body: { reason: "Erreur de saisie." } });
  check(
    paid.status === 409 && paid.error === "Ce paiement est déjà confirmé : il ne peut plus être modifié.",
    "paiement confirmé : annulation refusée (409, il se rembourse)",
  );
  const missing = await request("POST", `${P}/pay-inconnu/annulation`, { body: { reason: "Erreur de saisie." } });
  check(missing.status === 404 && missing.error === "Paiement introuvable.", "paiement inconnu (404)");

  /* ---------- Facture libre émise par erreur ---------- */
  const line = { description: "Audit de site", quantity: 1, unitPriceFCFA: 50_000, totalFCFA: 50_000 };
  const issue = async () =>
    (await call("POST", "/api/invoices/generate", { clientName: "Client Test", items: [line] })).data?.invoice
      ?.invoiceNumber;
  const free = await issue();
  check(!!free, "facture libre émise par l'admin");
  const F = (n) => `/api/v1/documents/factures/${n}/annulation`;
  const short = await call("POST", F(free), { reason: "non" });
  check(
    short.status === 400 && short.error === REASON_REQUIRED && !!short.data?.fieldErrors?.reason,
    "facture : motif obligatoire (400)",
  );
  const done = await call("POST", F(free), { reason: "Facture émise par erreur." });
  check(
    done.ok && done.data?.invoice?.paymentStatus === "ANNULEE" && done.data.invoice.invoiceNumber === free,
    "facture en attente → annulée, numéro conservé",
    done.error,
  );
  const twice = await call("POST", F(free), { reason: "Encore une fois." });
  check(twice.ok && twice.data?.invoice?.paymentStatus === "ANNULEE", "facture déjà annulée : même réponse");
  const verify = await call("GET", `/api/v1/documents/factures/${free}/verification`);
  check(
    verify.ok && verify.data?.verification?.valid === false && verify.data.verification.paymentStatus === "ANNULEE",
    "vérification publique : facture annulée, plus valable",
  );
  const paidNumber = await issue();
  db().invoices.find((i) => i.invoiceNumber === paidNumber).paymentStatus = "PAYEE";
  const paidInvoice = await call("POST", F(paidNumber), { reason: "Facture émise par erreur." });
  check(
    paidInvoice.status === 409 &&
      paidInvoice.error === "Cette facture est payée : elle ne s'annule que par un remboursement intégral.",
    "facture payée : annulation refusée (409)",
  );
  check(
    (await call("POST", F("FAC-2099-9999"), { reason: "Facture émise par erreur." })).status === 404,
    "facture inconnue (404)",
  );
  await login("771000001", "4826");
  check(
    (await call("POST", F(paidNumber), { reason: "Je n'en veux plus." })).status === 403,
    "client : annulation refusée (403)",
  );

  /* ---------- Profil archivé ---------- */
  const base = db().users.find((u) => u.cleanPhone === "771000001");
  db().users.push({
    ...base,
    id: "usr-test-etat-1",
    phone: "+221 77 100 00 81",
    cleanPhone: "771000081",
    email: "etat1@test.senauratech.sn",
    fullName: "Titulaire États",
    role: "CLIENT",
    pinHash: hashPin("8181"),
    failedAttempts: 0,
    lockedUntil: null,
  });
  const ask = (displayName) => ({
    profile: { profileType: "VENDEUR", displayName },
    subscription: { planId: "vendeur_pro", planName: "x", billingCycle: "MONTHLY", paymentMethod: "WAVE" },
  });
  await login("771000081", "8181");
  const first = await call("POST", "/api/profiles", ask("Boutique États"));
  const id = first.data?.profile?.id;
  check(first.status === 201 && !!id, "profil vendeur demandé", first.error);

  await login("771000009", "9999");
  const S = `/api/admin/profiles/${id}/status`;
  check((await call("PUT", S, { status: "SUSPENDED" })).ok, "admin : profil suspendu");
  check((await call("DELETE", `/api/admin/profiles/${id}`)).ok, "admin : profil supprimé (archivé)");
  const listed = (await call("GET", "/api/admin/profiles")).data?.profiles ?? [];
  check(!listed.some((p) => p.id === id), "profil archivé : retiré des listes");
  const revive = await call("PUT", S, { status: "ACTIVE" });
  check(
    revive.status === 409 && revive.error === "Ce profil a été supprimé : le titulaire doit en refaire la demande.",
    "profil archivé : plus réactivable par l'admin (409 ProfilArchive)",
    `${revive.status} ${revive.error}`,
  );
  check((await call("DELETE", `/api/admin/profiles/${id}`)).status === 404, "profil archivé : déjà supprimé (404)");

  await login("771000081", "8181");
  const back = await call("POST", "/api/profiles", ask("Boutique États (retour)"));
  check(
    back.status === 201 && back.data?.profile?.id === id && back.data.profile.status === "PENDING",
    "le titulaire le redemande : même profil, en attente",
    back.error,
  );
  await login("771000009", "9999");
  check((await call("PUT", S, { status: "ACTIVE" })).ok, "profil redemandé : l'admin peut de nouveau l'activer");
}
