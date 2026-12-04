/**
 * Parrainage par lien d'ambassadeur (?amb=) : mémorisation 30 jours (via @/shared/storage), code joint au passage de
 * commande (referrerAccepted) et à l'inscription (prospect « Parrainage inscription »). Un code invalide ne bloque rien.
 */
export default async function ({ call, request, login, check, jiti }) {
  console.log("Parrainage");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  const referral = await jiti.import("@/services/api/endpoints/referral.ts");
  const { appStorage } = await jiti.import("@/shared/storage/index.ts");
  const logout = () => {
    setAuthToken(null);
    writeSessionCookie(null);
  };
  const panier = (referrerCode) => ({
    items: [{ productId: "PROD-ST-004", quantity: 1 }],
    paymentMethod: "wave",
    customer: { fullName: "Ibrahima Fall", phone: "776543210", address: "Rue 5, Pikine" },
    ...(referrerCode !== undefined ? { referrerCode } : {}),
  });

  /* ---------- Mémorisation à l'arrivée ---------- */
  logout();
  referral.clearAmbassadorReferrer();
  const unknown = await referral.captureReferrerFromUrl("?amb=SAT-AMB-9999");
  check(unknown === null && referral.readAmbassadorReferrer() === null, "matricule inconnu : rien n'est mémorisé");
  const suspended = await referral.captureReferrerFromUrl("?amb=SAT-AMB-0004");
  check(suspended === null, "ambassadeur suspendu : rien n'est mémorisé");
  const kept = await referral.captureReferrerFromUrl("?tab=boutique&amb=sat-amb-0007");
  check(
    kept?.code === "SAT-AMB-0007" && kept.name === "Ousmane Gueye",
    "ambassadeur actif : matricule (mis en majuscules) et nom mémorisés",
    JSON.stringify(kept),
  );
  const saved = appStorage.local.getJSON("sat_referrer", null);
  appStorage.local.setJSON("sat_referrer", { ...saved, at: new Date(Date.now() - 31 * 86_400_000).toISOString() });
  check(referral.readAmbassadorReferrer() === null, "parrainage de plus de 30 jours : oublié");
  appStorage.local.setJSON("sat_referrer", saved);

  /* ---------- Passage de commande ---------- */
  const accepted = await request("POST", "/api/checkout/process", { body: panier("sat-amb-0007") });
  check(
    accepted.status === 201 && accepted.data?.referrerAccepted === true,
    "commande parrainée : referrerAccepted",
    accepted.error,
  );
  const stored = db().orders.find((o) => o.id === accepted.data?.order?.id);
  check(stored?.referrerCode === "SAT-AMB-0007", "parrain figé sur la commande (instantané)");
  check(!("referrerCode" in (accepted.data?.order || {})), "le parrain n'est pas renvoyé dans la commande");
  const malformed = await request("POST", "/api/checkout/process", { body: panier("<script>") });
  check(
    malformed.status === 201 && malformed.data?.referrerAccepted === false,
    "code mal formé : commande acceptée, referrerAccepted false",
    `${malformed.status} ${malformed.error}`,
  );
  const inactive = await request("POST", "/api/checkout/process", { body: panier("SAT-AMB-0004") });
  check(
    inactive.status === 201 && inactive.data?.referrerAccepted === false,
    "ambassadeur suspendu : ignoré sans erreur",
  );
  const none = await request("POST", "/api/checkout/process", { body: panier() });
  check(none.status === 201 && !("referrerAccepted" in none.data), "sans code : referrerAccepted absent");
  await login("771000007", "7777"); // l'ambassadeur lui-même
  const self = await request("POST", "/api/checkout/process", {
    body: { ...panier("SAT-AMB-0007"), customer: { address: "Quartier Escale, Thiès" } },
  });
  check(self.status === 201 && self.data?.referrerAccepted === false, "auto-parrainage : ignoré", self.error);

  /* ---------- Inscription ---------- */
  logout();
  const prospects = db().prospects.length;
  const signup = await call("POST", "/api/db/users/sync", {
    user: { fullName: "Mariètou Ka", phone: "781234560", role: "CLIENT", region: "Thiès" },
    pin: "2468",
    referrerCode: " sat-amb-0007 ",
  });
  check(
    signup.status === 201 && signup.data?.referrerAccepted === true,
    "inscription parrainée : retenue",
    signup.error,
  );
  const prospect = db().prospects.find((p) => p.contactName === "Mariètou Ka");
  check(
    db().prospects.length === prospects + 1 &&
      prospect?.ambassadorCode === "SAT-AMB-0007" &&
      prospect.source === "Parrainage inscription",
    "prospect « Parrainage inscription » créé pour l'ambassadeur (sans commission)",
  );
  check(!("referrerCode" in (signup.data?.user || {})), "code jamais enregistré sur le compte");
  logout();
  const badSignup = await call("POST", "/api/db/users/sync", {
    user: { fullName: "Saliou Ndao", phone: "781234561", role: "CLIENT" },
    pin: "1357",
    referrerCode: "??",
  });
  check(
    badSignup.status === 201 && badSignup.data?.referrerAccepted === false,
    "inscription avec code mal formé : acceptée",
  );
  logout();
  referral.clearAmbassadorReferrer();
}
