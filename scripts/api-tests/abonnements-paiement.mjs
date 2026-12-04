/**
 * Abonnements : essai gratuit (en attente puis démarré à la validation du profil par l'admin, 422 si indisponible ou
 * déjà utilisé) et paiement d'une formule (objet SUBSCRIPTION : initié par le titulaire, confirmé par l'admin →
 * abonnement ACTIVE, échéance enchaînée sur la période en cours), cloisonnement du paiement.
 */
const A = "/api/v1/abonnements";
const P = "/api/v1/paiements";
const DAY = 86_400_000;
const daysFromNow = (iso) => Math.round((Date.parse(iso) - Date.now()) / DAY);

export default async function ({ call, request, login, check, jiti }) {
  console.log("Abonnements : essai et paiement");
  const { db, hashPin } = await jiti.import("@/services/api/transport/mock/db.ts");

  // Deux comptes neufs (sans profil pro) pour ne pas dépendre des autres suites.
  const base = db().users.find((u) => u.cleanPhone === "771000001");
  const account = (n, pin) => ({
    ...base,
    id: `usr-test-abo-${n}`,
    phone: `+221 77 100 00 7${n}`,
    cleanPhone: `77100007${n}`,
    email: `abo${n}@test.senauratech.sn`,
    fullName: `Titulaire Abonnement ${n}`,
    role: "CLIENT",
    pinHash: hashPin(pin),
    failedAttempts: 0,
    lockedUntil: null,
  });
  db().users.push(account(1, "7171"), account(2, "7272"));
  const demande = (profileType, planId, paymentMethod, billingCycle = "MONTHLY") => ({
    profile: { profileType, displayName: "Titulaire Abonnement 1" },
    subscription: { planId, planName: "x", billingCycle, paymentMethod },
  });
  const mine = async (type) =>
    (await call("GET", `${A}/abonnements`)).data?.subscriptions?.filter((s) => s.profile_type === type) ?? [];

  /* ---------- Essai gratuit : en attente jusqu'à la validation de l'admin ---------- */
  await login("771000071", "7171");
  const essai = await call("POST", "/api/profiles", demande("VENDEUR", "vendeur_starter", "FREE"));
  const e = essai.data?.subscription;
  check(
    essai.status === 201 && e?.status === "PENDING_PAYMENT" && e.price_fcfa === 0 && !e.trial_ends_at,
    "essai demandé : en attente, prix 0, sans fin d'essai (ne démarre pas seul)",
    `${essai.status} ${essai.error} ${e?.trial_ends_at}`,
  );
  const sansPaiement = await request("POST", `${P}/paiements`, {
    body: { purpose: "SUBSCRIPTION", reference: e?.id, method: "wave" },
  });
  check(sansPaiement.status === 404, "essai : aucun paiement attendu (404)", `${sansPaiement.status}`);
  const sansEssai = await call("POST", "/api/profiles", demande("AMBASSADOR", "ambassador_free", "FREE", "FREE"));
  check(
    sansEssai.status === 422 && sansEssai.error === "L'essai gratuit n'est pas disponible pour cette formule.",
    "formule sans jours d'essai : 422",
    `${sansEssai.status} ${sansEssai.error}`,
  );

  await login("771000009", "9999");
  const valide = await call("PUT", "/api/admin/profiles/profile-usr-test-abo-1-VENDEUR/status", { status: "ACTIVE" });
  check(valide.ok, "admin : profil vendeur validé", valide.error);
  await login("771000071", "7171");
  const trial = (await mine("VENDEUR"))[0];
  check(
    trial?.status === "TRIAL" && daysFromNow(trial.trial_ends_at) === 30,
    "validation : l'essai démarre (TRIAL, 30 jours à partir de la validation)",
    `${trial?.status} ${trial?.trial_ends_at}`,
  );
  const encore = await call("POST", "/api/profiles", demande("VENDEUR", "vendeur_pro", "FREE"));
  check(encore.status === 422, "deuxième essai pour le même profil : 422", `${encore.status} ${encore.error}`);

  /* ---------- Formule payante : paiement SUBSCRIPTION ---------- */
  const paye = await call("POST", "/api/profiles", demande("FORMATEUR", "academy_starter", "ORANGE_MONEY"));
  const sub = paye.data?.subscription;
  check(paye.status === 201 && sub?.price_fcfa === 20000, "formule payante demandée (prix du catalogue)", paye.error);
  const init = { purpose: "SUBSCRIPTION", reference: sub?.id, method: "orange_money" };
  const i1 = await request("POST", `${P}/paiements`, { body: init });
  check(
    i1.status === 201 && i1.data?.payment.amountFCFA === 20000 && i1.data.payment.status === "EN_ATTENTE",
    "paiement de l'abonnement initié (montant fixé par l'abonnement)",
    `${i1.status} ${i1.error}`,
  );
  await login("771000072", "7272");
  const autre = await request("POST", `${P}/paiements`, { body: init });
  check(autre.status === 403, "payer l'abonnement d'un autre compte : 403", `${autre.status}`);
  check(
    (await call("GET", `${P}/paiements/${i1.data?.payment.id}`)).status === 404,
    "lire le paiement d'abonnement d'un autre : 404",
  );

  await login("771000009", "9999");
  const conf = await request("POST", `${P}/paiements/${i1.data?.payment.id}/confirmation`, {
    body: { operatorReference: "OM-ABO-0001" },
  });
  check(conf.ok, "admin : paiement de l'abonnement confirmé", conf.error);
  await login("771000071", "7171");
  const actif = (await mine("FORMATEUR")).find((s) => s.id === sub?.id);
  const fin = actif ? daysFromNow(actif.expires_at) : 0;
  check(
    actif?.status === "ACTIVE" && fin >= 28 && fin <= 31,
    "paiement confirmé : abonnement ACTIVE pour un mois",
    `${actif?.status} ${actif?.expires_at}`,
  );
  const enAttente = await request("POST", `${A}/abonnements/${sub?.id}/renouvellement`, { body: {} });
  check(enAttente.status === 422, "profil encore en attente de validation : renouvellement refusé (422)");

  /* ---------- Renouvellement payé : la période suit l'échéance en cours ---------- */
  await login("771000009", "9999");
  await call("PUT", "/api/admin/profiles/profile-usr-test-abo-1-FORMATEUR/status", { status: "ACTIVE" });
  await login("771000071", "7171");
  const garde = (await mine("FORMATEUR")).find((s) => s.id === sub?.id);
  check(garde?.expires_at === actif?.expires_at, "validation du profil : l'échéance payée est conservée");
  const ren = await request("POST", `${A}/abonnements/${sub?.id}/renouvellement`, {
    body: { billingCycle: "YEARLY", paymentMethod: "WAVE" },
  });
  const next = ren.data?.subscription;
  check(ren.status === 201 && next?.price_fcfa === 200000, "renouvellement annuel demandé", ren.error);
  const i2 = await request("POST", `${P}/paiements`, {
    body: { purpose: "SUBSCRIPTION", reference: next?.id, method: "wave" },
  });
  check(i2.status === 201, "paiement du renouvellement initié", i2.error);
  await login("771000009", "9999");
  await request("POST", `${P}/paiements/${i2.data?.payment.id}/confirmation`, { body: {} });
  await login("771000071", "7171");
  const prolonge = (await mine("FORMATEUR")).find((s) => s.id === next?.id);
  const ecart =
    prolonge && actif ? Math.round((Date.parse(prolonge.expires_at) - Date.parse(actif.expires_at)) / DAY) : 0;
  check(
    prolonge?.status === "ACTIVE" && ecart >= 365 && ecart <= 366,
    "renouvellement payé : un an à partir de l'échéance en cours",
    `${prolonge?.status} ${prolonge?.expires_at} (${ecart} j)`,
  );
}
