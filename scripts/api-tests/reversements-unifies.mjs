/**
 * Retraits : paiements (Reversement) est le seul maître. Demande du formateur → reversement RET-… dans la file de
 * paiements ; les routes historiques (academy, ambassadeurs) sont des façades de TraiterReversement : une seule
 * décision par demande, référence obligatoire (PAYE) et unique, motif (REJETE), 409 DemandeNonTransmise si la
 * demande n'est pas encore arrivée, 409 « solde vient de changer » sur un portefeuille occupé, cloisonnement.
 */
const P = "/api/v1/paiements";
const ACAD = "/api/admin/academy/payouts";
const TRAINER = "usr-test-formateur-1";

export default async function ({ call, request, login, check, jiti }) {
  console.log("Retraits unifiés (paiements, façades academy / ambassadeurs)");
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  const { paymentsDb } = await jiti.import("@/services/api/transport/mock/handlers/payments/state.ts");
  const admin = () => login("771000009", "9999");
  const trainer = () => login("771000005", "5555");
  const balance = async () => (await call("GET", "/api/trainer/earnings")).data?.earnings?.balanceFCFA ?? 0;
  const ask = (amountFCFA) =>
    request("POST", "/api/trainer/payouts/request", { body: { amountFCFA, method: "WAVE", phone: "77 100 00 05" } });
  const queue = async (query = "status=ALL&origin=ACADEMY") =>
    (await call("GET", `${P}/admin/reversements?${query}`)).data?.payouts ?? [];
  const decide = (id, body) => request("POST", `${P}/admin/reversements/${id}/decision`, { body });
  const process = (id, body) => request("POST", `${ACAD}/${id}/process`, { body });

  /* ---------- Demande du formateur → reversement numéroté dans paiements ---------- */
  await trainer();
  const before = await balance();
  check(before >= 15000, "formateur A : solde suffisant pour les essais", `${before}`);
  const d1 = await ask(5000);
  const p1 = d1.data?.payout;
  check(d1.status === 201 && p1?.status === "EN_ATTENTE", "demande de retrait enregistrée (EN_ATTENTE)", d1.error);
  check((await call("GET", `${P}/admin/reversements`)).status === 403, "file des reversements refusée au formateur");
  check((await process(p1?.id, { decision: "PAYE" })).status === 403, "traitement academy refusé au formateur");

  await admin();
  const r1 = (await queue()).find((r) => r.requestId === p1?.id);
  check(!!r1 && /^RET-\d{4}-\d{4}$/.test(r1.number ?? ""), "paiements : reversement ACADEMY numéroté RET-AAAA-NNNN");
  const histo = (await call("GET", `${ACAD}?status=ALL`)).data?.payouts ?? [];
  const h1 = histo.find((x) => x.id === p1?.id);
  check(
    !!h1 && h1.status === "EN_ATTENTE" && h1.trainerId === TRAINER && h1.amountFCFA === 5000,
    "liste academy (façade de lecture) : même demande, même forme",
  );

  /* ---------- Façade academy : référence obligatoire, motif, décision unique ---------- */
  const sansRef = await process(p1?.id, { decision: "PAYE" });
  check(
    sansRef.status === 400 &&
      sansRef.data?.fieldErrors?.transactionRef === "Saisissez la référence de la transaction effectuée.",
    "academy : PAYE sans référence refusé (400)",
    `${sansRef.status} ${sansRef.error}`,
  );
  const motifCourt = await process(p1?.id, { decision: "REJETE", note: "non" });
  check(motifCourt.status === 400 && !!motifCourt.data?.fieldErrors?.note, "academy : motif de rejet trop court (400)");
  const paye = await process(p1?.id, { decision: "PAYE", transactionRef: "WAVE-RET-7001" });
  check(
    paye.ok && paye.data?.payout?.status === "PAYE",
    "academy : versement enregistré avec sa référence",
    paye.error,
  );
  const r1b = (await queue()).find((r) => r.requestId === p1?.id);
  check(r1b?.status === "PAYE" && r1b.transactionRef === "WAVE-RET-7001", "paiements voit la même décision");
  const deux = await decide(r1b?.id, { decision: "REJETE", notes: "Doublon de décision" });
  check(
    deux.status === 409 && deux.error === "Cette demande de retrait a déjà été traitée.",
    "seconde décision par paiements : 409 (une seule décision)",
  );
  check(
    (await process("TPO-INCONNU", { decision: "REJETE", note: "Motif valable" })).status === 404,
    "demande inconnue : 404",
  );

  /* ---------- Décision par paiements → la façade academy refuse ensuite ---------- */
  await trainer();
  const p2 = (await ask(5000)).data?.payout;
  await admin();
  const r2 = (await queue()).find((r) => r.requestId === p2?.id);
  const refUsed = await decide(r2?.id, { decision: "PAYE", transactionRef: "wave-ret-7001" });
  check(
    refUsed.status === 409 && refUsed.data?.fieldErrors?.transactionRef === "Référence déjà utilisée.",
    "référence déjà utilisée (sans tenir compte de la casse) : 409",
  );
  const rejet = await decide(r2?.id, { decision: "REJETE", notes: "Numéro Wave incorrect" });
  check(rejet.ok && rejet.data?.payout?.status === "REJETE", "paiements : demande rejetée", rejet.error);
  const tard = await process(p2?.id, { decision: "PAYE", transactionRef: "WAVE-RET-7002" });
  check(
    tard.status === 409 && tard.error === "Cette demande a déjà été traitée.",
    "façade academy après paiements : 409",
  );
  await trainer();
  check(
    (await balance()) === before - 5000,
    "rejet : le montant redevient disponible (seul le versement payé est déduit)",
  );

  /* ---------- Demande pas encore reçue par paiements : 409 DemandeNonTransmise ---------- */
  const p3 = (await ask(5000)).data?.payout;
  const pay = paymentsDb(db());
  pay.reversements = pay.reversements.filter((r) => r.requestId !== p3?.id);
  pay.reversementsEnTransit.push(`ACADEMY:${p3?.id}`);
  await admin();
  const transit = await process(p3?.id, { decision: "PAYE", transactionRef: "WAVE-RET-7003" });
  check(
    transit.status === 409 &&
      transit.error ===
        "Cette demande n'est pas encore arrivée dans la file des paiements : réessayez dans un instant.",
    "academy : demande en transit → 409 DemandeNonTransmise",
    `${transit.status} ${transit.error}`,
  );
  check(!(await queue()).some((r) => r.requestId === p3?.id), "demande en transit absente de la file");
  pay.reversementsEnTransit = [];
  const recue = await process(p3?.id, { decision: "PAYE", transactionRef: "WAVE-RET-7003" });
  check(recue.ok, "une fois reçue : la décision passe", recue.error);

  /* ---------- Portefeuille occupé : 409, le solde n'a pas bougé ---------- */
  await trainer();
  const avant = await balance();
  db().walletLocks = [`ACADEMY:${TRAINER}`, "AMBASSADEURS:SAT-AMB-0007"];
  const occupe = await ask(5000);
  check(
    occupe.status === 409 && occupe.error === "Une autre opération est en cours sur votre solde. Réessayez.",
    "formateur : portefeuille occupé → 409",
  );
  check((await balance()) === avant, "409 : aucun montant réservé");
  await login("771000007", "7777");
  const amb = await request("POST", "/api/ambassadors/payouts/request", {
    body: { amountFCFA: 5000, payoutMethod: "WAVE", payoutPhone: "77 100 00 07" },
  });
  check(
    amb.status === 409 && amb.error === "Votre solde vient de changer. Réessayez.",
    "ambassadeur : 409 solde modifié",
  );
  db().walletLocks = [];

  /* ---------- Façade ambassadeurs : même file, même décision ---------- */
  await admin();
  const ambList = (await call("GET", "/api/ambassadors/payouts")).data?.payouts ?? [];
  const attente = ambList.find((p) => p.status === "EN_ATTENTE");
  const vue = (await queue("status=ALL&origin=AMBASSADEURS")).find((r) => r.requestId === attente?.id);
  check(!!attente && !!vue && vue.amountFCFA === attente.amountFCFA, "liste ambassadeurs lue dans paiements");
  if (attente) {
    pay.reversements = pay.reversements.filter((r) => r.requestId !== attente.id);
    pay.reversementsEnTransit.push(`AMBASSADEURS:${attente.id}`);
    const t = await request("POST", `/api/ambassadors/payouts/${attente.id}/process`, {
      body: { decision: "PAYE", transactionRef: "OM-AMB-7004" },
    });
    check(
      t.status === 409 && t.error === "Cette demande n'est pas encore arrivée dans la file des paiements : réessayez dans un instant.",
      "ambassadeurs : demande en transit → 409",
    );
    pay.reversementsEnTransit = [];
    const ok = await request("POST", `/api/ambassadors/payouts/${attente.id}/process`, {
      body: { decision: "PAYE", transactionRef: "OM-AMB-7004" },
    });
    check(ok.ok && ok.data?.payout?.transactionRef === "OM-AMB-7004", "ambassadeurs : versement enregistré", ok.error);
    const r = (await queue("status=ALL&origin=AMBASSADEURS")).find((x) => x.requestId === attente.id);
    const encore = await decide(r?.id, { decision: "PAYE", transactionRef: "OM-AMB-7005" });
    check(encore.status === 409, "paiements après la façade ambassadeurs : 409");
  }
}
