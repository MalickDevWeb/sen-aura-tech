/**
 * Paiements Wave / Orange Money (routes v1) : moyens configurables, initiation (mode manuel et automatique simulé),
 * rappel signé de l'opérateur, administration (confirmer, échec, rembourser, reversements), cloisonnement.
 */
export default async function ({ call, request, login, check, jiti }) {
  console.log("Paiements");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const logout = () => {
    setAuthToken(null);
    writeSessionCookie(null);
  };
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  const { paymentsDb } = await jiti.import("@/services/api/transport/mock/handlers/payments/state.ts");
  const { demoCallbackSignature } = await jiti.import("@/services/payments/demo-callback.ts");
  const P = "/api/v1/paiements";
  const callback = (op, body, signature) =>
    request("POST", `${P}/rappels/${op}`, { body, headers: { "X-Sat-Demo-Signature": signature } });

  /* ---------- Moyens (public, sans secret) ---------- */
  logout();
  const pub = await call("GET", `${P}/moyens`);
  check(pub.ok && pub.data.methods.length === 2, "moyens actifs lisibles sans compte", pub.error);
  check(
    pub.data?.methods.every((m) => !("keysConfigured" in m) && !("enabled" in m)),
    "route publique : aucun état des clés",
  );

  /* ---------- Initiation, mode manuel ---------- */
  await login("771000001", "4826");
  const panier = {
    items: [{ productId: "PROD-ST-003", quantity: 1 }],
    paymentMethod: "wave",
    customer: { address: "Rue 12, Sicap Liberté, Dakar" },
  };
  const cmd = await request("POST", "/api/checkout/process", { body: panier, idempotencyKey: "paiements-cmd-0001" });
  const orderId = cmd.data?.order?.id;
  check(cmd.ok && !!orderId, "commande créée pour le paiement", cmd.error);
  const init = { purpose: "ORDER", reference: orderId, method: "wave" };
  const sansCle = await call("POST", `${P}/paiements`, init);
  check(sansCle.status === 400, "initier sans Idempotency-Key : 400", `${sansCle.status}`);
  const i1 = await request("POST", `${P}/paiements`, { body: init, idempotencyKey: "paiements-init-0001" });
  check(
    i1.status === 201 && i1.data.next.mode === "manual" && i1.data.payment.status === "EN_ATTENTE",
    "initier (mode manuel) : instructions, paiement EN_ATTENTE",
    `${i1.status} ${i1.error}`,
  );
  check(
    i1.data?.payment.amountFCFA === cmd.data?.order.totalFCFA,
    "montant = total de la commande (jamais lu du corps)",
  );
  check(!!i1.data?.next.merchantNumber && i1.data.next.url.startsWith("https://wa.me/"), "numéro marchand + WhatsApp");
  const i2 = await request("POST", `${P}/paiements`, { body: init, idempotencyKey: "paiements-init-0002" });
  check(i2.ok && i2.data.payment.id === i1.data?.payment.id, "double initiation : même paiement");
  const payId = i1.data?.payment.id;

  await login("771000003", "3333");
  const autre = await request("POST", `${P}/paiements`, { body: init, idempotencyKey: "paiements-init-0003" });
  check(autre.status === 403, "initier le paiement d'un autre compte : 403", `${autre.status}`);
  check((await call("GET", `${P}/paiements/${payId}`)).status === 404, "lire le paiement d'un autre : 404");
  check((await call("GET", `${P}/admin/paiements`)).status === 403, "liste admin refusée à un vendeur (403)");

  /* ---------- Moyens (admin) ---------- */
  await login("771000009", "9999");
  const adm = await call("GET", `${P}/admin/moyens`);
  check(adm.ok && adm.data.methods.every((m) => m.keysConfigured === true), "admin : clés configurées (démo)");
  const auto = await call("PUT", `${P}/admin/moyens/wave`, { enabled: true, mode: "AUTOMATIQUE" });
  check(auto.ok && auto.data.method.mode === "AUTOMATIQUE", "Wave passe en AUTOMATIQUE", auto.error);
  paymentsDb(db()).paymentOperatorKeys.orange_money = false;
  const sansCles = await call("PUT", `${P}/admin/moyens/orange-money`, { enabled: true, mode: "AUTOMATIQUE" });
  check(
    sansCles.status === 422 && !!sansCles.data?.fieldErrors?.mode,
    "AUTOMATIQUE sans clés : 422",
    `${sansCles.status}`,
  );
  paymentsDb(db()).paymentOperatorKeys.orange_money = true;
  const sansNumero = await call("PUT", `${P}/admin/moyens/orange_money`, {
    enabled: true,
    mode: "MANUEL",
    merchantNumber: "",
  });
  check(
    sansNumero.status === 400 && !!sansNumero.data?.fieldErrors?.merchantNumber,
    "MANUEL sans numéro marchand : 400",
  );
  check(
    (await call("PUT", `${P}/admin/moyens/free`, { enabled: true, mode: "MANUEL" })).status === 404,
    "opérateur inconnu : 404",
  );

  /* ---------- Mode automatique simulé ---------- */
  await login("771000001", "4826");
  const i3 = await request("POST", `${P}/paiements`, { body: init, idempotencyKey: "paiements-init-0004" });
  check(
    i3.ok && i3.data.next.mode === "redirect" && i3.data.next.url.includes(`/paiement/simulation?paiement=${payId}`),
    "mode automatique : redirection vers l'opérateur (simulé)",
  );
  const rappel = {
    paymentReference: payId,
    operatorReference: "WAVE-TEST-0001",
    amountFCFA: i1.data?.payment.amountFCFA,
    currency: "XOF",
    status: "SUCCES",
  };
  check((await callback("wave", rappel, "demo-v1=00000000")).status === 401, "rappel à signature invalide : 401");
  const faux = { ...rappel, amountFCFA: 1 };
  const r0 = await callback("wave", faux, demoCallbackSignature("wave", faux));
  check(r0.ok && r0.data.received, "rappel signé au montant différent : reçu…");
  check((await call("GET", `${P}/paiements/${payId}`)).data?.payment.status === "EN_ATTENTE", "… mais sans effet");
  const r1 = await callback("wave", rappel, demoCallbackSignature("wave", rappel));
  const lu = await call("GET", `${P}/paiements/${payId}`);
  check(
    r1.ok && lu.data?.payment.status === "CONFIRME" && lu.data.payment.confirmedBy === "OPERATEUR",
    "rappel signé : CONFIRME (opérateur)",
  );
  const commande = await call("GET", `/api/orders/${orderId}`);
  check(commande.data?.order?.paymentStatus === "SUCCES", "la commande passe payée");
  check((await callback("wave", rappel, demoCallbackSignature("wave", rappel))).ok, "rappel rejoué : sans effet");
  const i4 = await request("POST", `${P}/paiements`, { body: init, idempotencyKey: "paiements-init-0005" });
  check(i4.status === 409, "initier un paiement confirmé : 409", `${i4.status}`);
  const mine = await call("GET", `${P}/paiements`);
  check(mine.ok && mine.data.payments.some((p) => p.id === payId), "Mes paiements : le paiement apparaît");

  /* ---------- Inscription Academy payante (purpose COURSE) ---------- */
  const inscrits = new Set(
    db()
      .enrollments.filter((e) => e.userId === mine.data?.payments[0]?.payerId)
      .map((e) => e.courseId),
  );
  const cours = db().courses.find((c) => c.priceFCFA > 0 && c.status !== "BROUILLON" && !inscrits.has(c.id));
  const ins = cours ? await call("POST", "/api/courses/enroll", { courseId: cours.id }) : null;
  check(!!ins?.ok && !!ins.data.enrollmentId, "inscription payante enregistrée", ins?.error);
  const ic = await request("POST", `${P}/paiements`, {
    body: { purpose: "COURSE", reference: ins?.data?.enrollmentId, method: "orange_money" },
  });
  check(
    ic.status === 201 && ic.data.payment.amountFCFA === cours?.priceFCFA,
    "paiement de l'inscription : montant de la formation",
    `${ic.status} ${ic.error}`,
  );

  /* ---------- Administration ---------- */
  await login("771000009", "9999");
  const confirmes = await call("GET", `${P}/admin/paiements?status=CONFIRME&method=wave`);
  check(confirmes.ok && confirmes.data.payments.some((p) => p.id === payId), "liste admin filtrée (statut, opérateur)");
  const trop = await request("POST", `${P}/paiements/${payId}/remboursements`, {
    body: { amountFCFA: 10_000_000, reason: "Retour produit", operatorReference: "RBT-TEST-01" },
  });
  check(trop.status === 422, "remboursement supérieur au paiement : 422", `${trop.status}`);
  const sansRef = await request("POST", `${P}/paiements/${payId}/remboursements`, {
    body: { amountFCFA: 1000, reason: "Retour produit" },
  });
  check(sansRef.status === 400 && !!sansRef.data?.fieldErrors?.operatorReference, "remboursement sans référence : 400");
  const rb = await request("POST", `${P}/paiements/${payId}/remboursements`, {
    body: { amountFCFA: 1000, reason: "Geste commercial", operatorReference: "RBT-TEST-02" },
  });
  check(
    rb.status === 201 && rb.data.payment.status === "PARTIELLEMENT_REMBOURSE",
    "remboursement partiel enregistré",
    rb.error,
  );
  const attente = (await call("GET", `${P}/admin/paiements`)).data?.payments ?? [];
  const cible = attente.find((p) => p.status === "EN_ATTENTE");
  check(!!cible, "paiements en attente listés (commandes du jeu de démo)");
  if (cible) {
    const ok1 = await request("POST", `${P}/paiements/${cible.id}/confirmation`, {
      body: { operatorReference: "WAVE-ADM-0001" },
    });
    check(ok1.ok && ok1.data.payment.confirmedBy === "ADMIN", "confirmation par l'admin", ok1.error);
    const echec = await call("POST", `${P}/paiements/${cible.id}/echec`, { reason: "Pas reçu" });
    check(echec.status === 409, "déclarer l'échec d'un paiement confirmé : 409");
  }
  const rev = await call("GET", `${P}/admin/reversements`);
  const demande = rev.data?.payouts?.[0];
  check(rev.ok && !!demande && demande.status === "EN_ATTENTE", "reversements en attente listés", rev.error);
  if (demande) {
    const dSansRef = await request("POST", `${P}/admin/reversements/${demande.id}/decision`, {
      body: { decision: "PAYE" },
    });
    check(dSansRef.status === 400 && !!dSansRef.data?.fieldErrors?.transactionRef, "PAYE sans référence : 400");
    const court = await request("POST", `${P}/admin/reversements/${demande.id}/decision`, {
      body: { decision: "REJETE", notes: "non" },
    });
    check(court.status === 400 && !!court.data?.fieldErrors?.notes, "REJETE sans motif suffisant : 400");
    const paye = await request("POST", `${P}/admin/reversements/${demande.id}/decision`, {
      body: { decision: "PAYE", transactionRef: "WAVE-VERS-0001" },
    });
    check(paye.ok && paye.data.payout.status === "PAYE", "reversement payé avec sa référence", paye.error);
    const encore = await request("POST", `${P}/admin/reversements/${demande.id}/decision`, {
      body: { decision: "PAYE", transactionRef: "WAVE-VERS-0002" },
    });
    check(encore.status === 409, "reversement déjà traité : 409");
  }
  await call("PUT", `${P}/admin/moyens/wave`, { enabled: true, mode: "MANUEL", merchantNumber: "70 533 46 11" });
}
