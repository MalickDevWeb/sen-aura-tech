/** Devis « en étude » : POST /api/v1/devis/admin/devis/:id/etude (admin, EN_ATTENTE → EN_ETUDE seulement). */
export default async function ({ call, login, check }) {
  console.log("Devis en étude");
  const etude = (id) => call("POST", `/api/v1/devis/admin/devis/${encodeURIComponent(id)}/etude`);

  // Client (PIN modifié plus haut dans test-mock-api.mjs) : nouvelle demande EN_ATTENTE
  await login("771000001", "4826");
  const submit = await call("POST", "/api/quotes/submit", {
    pole: "SOLUTIONS_NUMERIQUES",
    serviceTitle: "Application de prise de rendez-vous (test étude)",
    description: "Prise de rendez-vous en ligne pour un cabinet médical de Dakar, avec rappels par SMS.",
    region: "Dakar",
  });
  const id = submit.data?.quote?.id;
  check(submit.ok && submit.data.quote.status === "EN_ATTENTE", "demande de devis créée EN_ATTENTE", submit.error);
  const byClient = await etude(id);
  check(byClient.status === 403, "le client ne peut pas mettre en étude (403)", `${byClient.status}`);

  await login("771000009", "9999");
  check((await etude("DEV-2000-9999")).status === 404, "devis inconnu (404)");
  const started = await etude(id);
  check(
    started.ok && started.data.quote.status === "EN_ETUDE" && started.data.quote.id === id,
    "l'admin met la demande en étude",
    started.error,
  );
  const again = await etude(id);
  check(
    again.status === 409 && again.error === "Seule une demande en attente peut être mise à l'étude.",
    "déjà en étude : refusé (409)",
    `${again.status} ${again.error}`,
  );
  const log = await call("GET", "/api/admin/audit-log?action=QUOTE_IN_REVIEW");
  check(
    log.data?.entries?.some((e) => e.targetId === id),
    "action journalisée QUOTE_IN_REVIEW",
    log.error,
  );

  // Côté client : statut « En étude » visible, annulation refusée
  await login("771000001", "4826");
  const mine = await call("GET", "/api/quotes");
  check(mine.data?.quotes?.find((q) => q.id === id)?.status === "EN_ETUDE", "le client voit sa demande « En étude »");
  const cancel = await call("DELETE", `/api/quotes/${encodeURIComponent(id)}`);
  check(cancel.status === 409, "le client ne peut plus annuler une demande en étude (409)", `${cancel.status}`);

  // Une proposition chiffrée reste possible, puis plus de retour « en étude »
  await login("771000009", "9999");
  const proposal = await call("PUT", `/api/quotes/${encodeURIComponent(id)}/proposal`, {
    proposalAmountFCFA: 450000,
    items: [{ description: "Développement", quantity: 1, unitPriceFCFA: 450000, totalFCFA: 450000 }],
  });
  check(
    proposal.ok && proposal.data.quote.status === "PROPOSITION_ENVOYEE",
    "proposition après l'étude",
    proposal.error,
  );
  check((await etude(id)).status === 409, "proposition envoyée : plus de mise en étude (409)");
  await call("DELETE", `/api/quotes/${encodeURIComponent(id)}`);
}
