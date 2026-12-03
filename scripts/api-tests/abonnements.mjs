/** Abonnements des profils pro (routes v1) : catalogue des formules, mes abonnements, renouvellement, prix serveur. */
const A = "/api/v1/abonnements";

export default async function ({ call, request, login, check }) {
  console.log("Abonnements");

  // Catalogue public : le serveur fixe les prix.
  const all = await call("GET", `${A}/formules`);
  const business = all.data?.plans?.find((p) => p.id === "pro_business");
  check(all.ok && business?.priceMonthlyFCFA === 25000, "catalogue public avec les prix du serveur", all.error);
  check(
    !all.data?.plans?.some((p) => ["pending", "admin-grant", "admin-validation"].includes(p.id)),
    "aucune formule technique dans le catalogue",
  );
  const vendor = await call("GET", `${A}/formules?profileType=VENDEUR`);
  check(vendor.ok && vendor.data.plans.every((p) => p.profileType === "VENDEUR"), "filtre par type de profil");
  const bad = await call("GET", `${A}/formules?profileType=CLIENT`);
  check(bad.status === 400 && bad.error === "Type de profil invalide.", "type CLIENT refusé (400)", bad.error);

  // Prestataire Moussa : abonnement en cours puis renouvellement.
  await login("771000002", "2222");
  const mine = await call("GET", `${A}/abonnements`);
  const current = mine.data?.subscriptions?.find((s) => s.profile_type === "PROFESSIONAL" && s.status === "ACTIVE");
  check(
    mine.ok && current?.plan_id === "pro_business",
    "mes abonnements : formule en cours et type du profil",
    mine.error,
  );
  if (current) {
    const sansCle = await call("POST", `${A}/abonnements/${current.id}/renouvellement`, {});
    check(sansCle.status === 400, "renouvellement sans Idempotency-Key refusé (400)", `${sansCle.status}`);
    const formule = await request("POST", `${A}/abonnements/${current.id}/renouvellement`, {
      body: { planId: "vendeur_pro" },
    });
    check(
      formule.status === 400 && formule.error === "Formule d'abonnement invalide.",
      "formule d'un autre type (400)",
    );
    const r = await request("POST", `${A}/abonnements/${current.id}/renouvellement`, {
      body: { planId: "pro_elite", billingCycle: "YEARLY", paymentMethod: "WAVE", priceFCFA: 1 },
    });
    const sub = r.data?.subscription;
    check(
      r.status === 201 && sub?.status === "PENDING_PAYMENT" && sub?.price_fcfa === 450000 && !sub?.expires_at,
      "renouvellement : EN ATTENTE DE PAIEMENT au prix du catalogue",
      `${r.status} ${r.error} ${sub?.price_fcfa}`,
    );
    const again = await request("POST", `${A}/abonnements/${current.id}/renouvellement`, { body: {} });
    check(again.status === 409, "deuxième demande en attente refusée (409)", `${again.status} ${again.error}`);

    // Cloisonnement : l'abonnement d'un autre compte est introuvable.
    await login("771000003", "3333");
    const other = await request("POST", `${A}/abonnements/${current.id}/renouvellement`, { body: {} });
    check(other.status === 404 && other.error === "Abonnement introuvable.", "abonnement d'un autre compte (404)");
    const theirs = await call("GET", `${A}/abonnements`);
    check(!theirs.data?.subscriptions?.some((s) => s.id === current.id), "chacun ne voit que ses abonnements");
  }

  // Profil en attente de validation : renouvellement impossible (422).
  await login("771000011", "1212");
  const pend = (await call("GET", `${A}/abonnements`)).data?.subscriptions?.[0];
  if (pend) {
    const p = await request("POST", `${A}/abonnements/${pend.id}/renouvellement`, { body: {} });
    check(p.status === 422, "profil en attente de validation : renouvellement refusé (422)", `${p.status} ${p.error}`);
  }

  // Demande d'activation : le prix envoyé par le navigateur est ignoré, une seule demande en attente.
  await login("771000008", "8888");
  const body = (planId) => ({
    profile: { profileType: "FORMATEUR", displayName: "Mariama Formation" },
    subscription: { planId, planName: "x", billingCycle: "MONTHLY", priceFCFA: 10, paymentMethod: "WAVE" },
  });
  const unknown = await call("POST", "/api/profiles", body("pro_elite"));
  check(unknown.status === 400, "activation : formule d'un autre type refusée (400)", unknown.error);
  const act = await call("POST", "/api/profiles", body("academy_pro"));
  check(
    act.status === 201 &&
      act.data.subscription.price_fcfa === 35000 &&
      act.data.subscription.plan_name === "Academy Pro",
    "activation : prix et nom repris du catalogue",
    `${act.status} ${act.error}`,
  );
  const twice = await call("POST", "/api/profiles", body("academy_pro"));
  check(twice.status === 409, "activation : deuxième demande en attente refusée (409)", `${twice.status}`);
}
