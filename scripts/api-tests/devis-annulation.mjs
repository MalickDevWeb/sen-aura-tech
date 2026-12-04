/**
 * Devis : code partenaire, règlement d'un devis accepté (objet QUOTE), annulation par l'admin
 * (POST /api/v1/devis/admin/devis/:id/annulation) et suppression = archivage (409 pour un devis accepté).
 */
export default async function ({ call, request, login, check }) {
  console.log("Devis : partenaire, règlement, annulation");
  const enc = encodeURIComponent;
  const cancel = (id, body) => call("POST", `/api/v1/devis/admin/devis/${enc(id)}/annulation`, body);

  // Client : demande apportée par Teranga Digital (PART-001, VALIDE) ; code inconnu ignoré sans erreur
  await login("771000001", "4826");
  const base = {
    pole: "INFRASTRUCTURES_TECHNIQUES",
    description: "Installation d'un réseau Wi-Fi maillé dans une villa de trois niveaux à Mermoz.",
    region: "Dakar",
  };
  const sub = await call("POST", "/api/quotes/submit", {
    ...base,
    serviceTitle: "Wi-Fi maillé (test annulation)",
    partnerCode: " part-001 ",
  });
  const id = sub.data?.quote?.id;
  check(
    sub.status === 201 && sub.data.partnerAccepted === true && sub.data.quote.partnerCode === "PART-001",
    "code partenaire VALIDE retenu (rogné, majuscules) : partnerAccepted",
    `${sub.status} ${sub.error}`,
  );
  const ghost = await call("POST", "/api/quotes/submit", {
    ...base,
    serviceTitle: "Wi-Fi (partenaire inconnu)",
    partnerCode: "PART-999",
  });
  check(
    ghost.status === 201 && ghost.data.partnerAccepted === false && !ghost.data.quote.partnerCode,
    "partenaire inconnu : ignoré sans erreur (partnerAccepted false)",
  );
  const none = await call("POST", "/api/quotes/submit", { ...base, serviceTitle: "Wi-Fi (sans partenaire)" });
  check(none.status === 201 && !("partnerAccepted" in none.data), "sans code : partnerAccepted absent");
  const bad = await call("POST", "/api/quotes/submit", {
    ...base,
    serviceTitle: "Wi-Fi (code mal formé)",
    partnerCode: "TERANGA",
  });
  check(bad.status === 400 && !!bad.data?.fieldErrors?.partnerCode, "code mal formé : 400 + fieldErrors");

  // Admin : proposition ; client : acceptation → projet partenaire EN_COURS et paiement attendu
  await login("771000009", "9999");
  check(
    (await cancel(id, { reason: "Client injoignable depuis 3 semaines." })).status === 409,
    "devis pas accepté : annulation refusée (409)",
  );
  await call("PUT", `/api/quotes/${enc(id)}/proposal`, { proposalAmountFCFA: 250000 });
  await login("771000001", "4826");
  const accepted = await call("PUT", `/api/quotes/${enc(id)}/decision`, { decision: "ACCEPTE" });
  check(accepted.ok && accepted.data.quote.status === "VALIDE", "client : proposition acceptée", accepted.error);
  const mine = (await call("GET", "/api/client/quotes")).data?.quotes?.find((q) => q.id === id);
  check(mine?.paymentStatus === "EN_ATTENTE", "devis accepté : règlement « EN_ATTENTE »", mine?.paymentStatus);
  const pay = await request("POST", "/api/v1/paiements/paiements", {
    body: { purpose: "QUOTE", reference: id, method: "wave" },
  });
  check(
    pay.status === 201 && pay.data?.payment?.amountFCFA === 250000 && pay.data.payment.status === "EN_ATTENTE",
    "client : paiement du devis lancé (montant de la proposition)",
    `${pay.status} ${pay.error}`,
  );

  // Suppression d'un devis accepté : 409, même pour l'admin
  await login("771000009", "9999");
  const del = await call("DELETE", `/api/quotes/${enc(id)}`);
  check(
    del.status === 409 && del.error.startsWith("Ce devis a été accepté : il ne peut pas être supprimé."),
    "suppression d'un devis accepté : 409 (annuler à la place)",
    `${del.status} ${del.error}`,
  );
  const projects = (await call("GET", "/api/partners/projects?partnerId=PART-001")).data?.projects ?? [];
  check(
    projects.some((p) => p.title === "Wi-Fi maillé (test annulation)" && p.status === "EN_COURS"),
    "projet partenaire EN_COURS ouvert à l'acceptation",
  );

  // Annulation : rôle, motif, succès, idempotence, effets
  await login("771000001", "4826");
  check((await cancel(id, { reason: "Je change d'avis." })).status === 403, "client : annulation refusée (403)");
  await login("771000009", "9999");
  check((await cancel("DEV-2000-9999", { reason: "Motif quelconque." })).status === 404, "devis inconnu : 404");
  const short = await cancel(id, { reason: "non" });
  check(
    short.status === 400 && short.error === "Indiquez le motif de l'annulation (5 caractères minimum).",
    "motif trop court : 400 (message du contrat)",
    `${short.status} ${short.error}`,
  );
  const done = await cancel(id, { reason: "Chantier abandonné par le client." });
  check(
    done.ok &&
      done.data.quote.status === "ANNULE" &&
      done.data.quote.cancelReason === "Chantier abandonné par le client." &&
      !!done.data.quote.cancelledAt,
    "admin : devis accepté annulé (ANNULE, motif, date)",
    done.error,
  );
  const again = await cancel(id, { reason: "Deuxième envoi du même motif." });
  check(
    again.ok && again.data.quote.cancelReason === "Chantier abandonné par le client.",
    "déjà annulé : même réponse, sans nouvel effet",
  );
  const after = (await call("GET", "/api/partners/projects?partnerId=PART-001")).data?.projects ?? [];
  check(
    after.some((p) => p.title === "Wi-Fi maillé (test annulation)" && p.status === "ANNULE"),
    "projet partenaire annulé avec le devis",
  );
  const payments =
    (await call("GET", "/api/v1/paiements/admin/paiements?status=ALL&purpose=QUOTE")).data?.payments ?? [];
  check(payments.find((p) => p.objectReference === id)?.status === "ANNULE", "paiement attendu du devis annulé");
  const log = await call("GET", "/api/admin/audit-log?action=QUOTE_CANCELLED");
  check(
    log.data?.entries?.some((e) => e.targetId === id),
    "action journalisée QUOTE_CANCELLED",
  );
  check((await call("DELETE", `/api/quotes/${enc(id)}`)).status === 409, "devis annulé : suppression refusée (409)");

  // Suppression = archivage : le devis disparaît des listes, il n'est plus accessible
  const gone = await call("DELETE", `/api/quotes/${enc(none.data.quote.id)}`);
  check(gone.ok && gone.data.deleted === none.data.quote.id, "devis non accepté : supprimé (archivé)");
  const list = (await call("GET", "/api/db/quotes")).data?.quotes ?? [];
  check(!list.some((q) => q.id === none.data.quote.id), "devis archivé caché des listes");
  check(
    (await call("POST", `/api/v1/devis/admin/devis/${enc(none.data.quote.id)}/etude`)).status === 404,
    "devis archivé : introuvable (404)",
  );
}
