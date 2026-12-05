/**
 * Parcours « abonnements » (2/2) : après paiement + validation, le titulaire voit Vendeur ACTIVE et Formateur TRIAL,
 * bascule sur chaque profil (session rechargée), revient au profil Client ; l'admin suspend le profil Vendeur
 * (abonnement SUSPENDED, bascule refusée) puis le réactive ; le titulaire renouvelle (nouvel abonnement en attente).
 * Utilise etat.abo de la partie 1.
 */
const pause = () => new Promise((r) => setTimeout(r, 1500));
async function attendre(fn, ok) {
  let r;
  for (let i = 0; i < 10; i++) {
    r = await fn();
    if (ok(r)) return r;
    await pause();
  }
  return r;
}
const vu = (r) => `${r?.status} ${r?.error ?? ""}`;
/** Connexion de l'ADMIN partagé : 409 « modifié entre-temps » si un autre parcours se connecte au même instant. */
async function essayer(f) {
  for (let i = 0; ; i++) {
    try {
      return await f();
    } catch (e) {
      if (i >= 3 || !/modifié entre-temps/.test(String(e))) throw e;
      console.log("  …    connexion en conflit (409) : nouvel essai");
      await pause();
    }
  }
}

export default async function ({ jiti, call, check, login, etat }) {
  if (!etat.abo?.vendeur?.profil)
    return check(false, "partie 1 des abonnements absente (lancer le filtre « 50-abonnements »)");
  const { subscriptionsApi } = await jiti.import("@/services/api/endpoints/abonnements.ts");
  const { profilesApi } = await jiti.import("@/services/api/endpoints/profiles.ts");
  const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
  const { adminApi } = await jiti.import("@/services/api/endpoints/admin.ts");
  const { titulaire, vendeur, formateur } = etat.abo;
  const statutDe = (r, id) => r?.data?.subscriptions?.find((s) => s.id === id)?.status;

  // ---- Titulaire : profils actifs, bascules ----
  await essayer(() => login(titulaire));
  const actifs = await attendre(
    () => subscriptionsApi.mine(),
    (r) => statutDe(r, vendeur.abo) === "ACTIVE" && statutDe(r, formateur.abo) === "TRIAL",
  );
  check(
    statutDe(actifs, vendeur.abo) === "ACTIVE",
    "abonnement Vendeur ACTIVE (paiement confirmé + validation)",
    statutDe(actifs, vendeur.abo),
  );
  const ligneV = actifs.data?.subscriptions?.find((s) => s.id === vendeur.abo);
  check(
    !!ligneV?.expires_at && ligneV.expires_at > new Date().toISOString(),
    "abonnement Vendeur : échéance future",
    ligneV?.expires_at,
  );
  const ligneF = actifs.data?.subscriptions?.find((s) => s.id === formateur.abo);
  check(
    ligneF?.status === "TRIAL" && !!ligneF.trial_ends_at,
    "abonnement Formateur en essai (TRIAL, fin d'essai fixée)",
    ligneF?.status,
  );

  const profils = await attendre(
    () => profilesApi.list(),
    (r) => r.data?.profiles?.filter((x) => x.status === "ACTIVE").length === 2,
  );
  check(
    profils.data?.profiles?.filter((x) => x.status === "ACTIVE").length === 2,
    "identite : profils Vendeur et Formateur ACTIVE",
    vu(profils),
  );
  check(
    !profils.data?.profiles?.some((x) => x.profile_type === "PROFESSIONAL"),
    "identite : profil archivé absent de la liste",
  );

  const surV = await attendre(
    () => profilesApi.switchTo(vendeur.profil),
    (r) => r.ok,
  );
  check(
    surV.ok && surV.data.activeProfile === "VENDEUR" && surV.data.profile?.id === vendeur.profil,
    "bascule sur le profil Vendeur",
    vu(surV),
  );
  const session = await authApi.restoreSession();
  check(
    session.ok && session.data.activeProfile === "VENDEUR",
    "session rechargée : profil Vendeur conservé",
    session.data?.activeProfile,
  );
  const surF = await profilesApi.switchTo(formateur.profil);
  check(surF.ok && surF.data.activeProfile === "FORMATEUR", "bascule sur le profil Formateur (essai)", vu(surF));
  const retour = await call("POST", "/api/v1/identite/comptes/moi/profils/CLIENT/bascule");
  check(
    retour.ok && retour.data?.activeProfile === "CLIENT" && retour.data?.profile === null,
    "retour au profil Client (route v1)",
    vu(retour),
  );

  // ---- Admin : voit, suspend ----
  await essayer(() => login("ADMIN"));
  const vue = await adminApi.listProfiles();
  const admV = vue.data?.profiles?.find((x) => x.id === vendeur.profil);
  check(
    admV?.status === "ACTIVE" && admV.subscriptions?.[0]?.status === "ACTIVE",
    "admin : profil et abonnement Vendeur ACTIVE",
    `${admV?.status}/${admV?.subscriptions?.[0]?.status}`,
  );
  const susp = await adminApi.setProfileStatus(vendeur.profil, "SUSPENDED");
  check(susp.ok && susp.data.profile?.status === "SUSPENDED", "admin : profil Vendeur suspendu", vu(susp));
  const vueS = await attendre(
    () => adminApi.listProfiles(),
    (r) => r.data?.profiles?.find((x) => x.id === vendeur.profil)?.subscriptions?.[0]?.status === "SUSPENDED",
  );
  check(
    vueS.data?.profiles?.find((x) => x.id === vendeur.profil)?.subscriptions?.[0]?.status === "SUSPENDED",
    "admin : abonnement Vendeur SUSPENDED",
  );
  const statutFaux = await call("PUT", `/api/v1/identite/admin/profils/${vendeur.profil}/statut`, { status: "PAYE" });
  check(
    statutFaux.status === 400 && statutFaux.error === "Le statut n'est pas valide.",
    "admin : statut inconnu → 400",
    vu(statutFaux),
  );

  // ---- Titulaire : profil suspendu ----
  await essayer(() => login(titulaire));
  const suspendu = await attendre(
    () => subscriptionsApi.mine(),
    (r) => statutDe(r, vendeur.abo) === "SUSPENDED",
  );
  check(
    statutDe(suspendu, vendeur.abo) === "SUSPENDED",
    "titulaire : abonnement Vendeur SUSPENDED",
    statutDe(suspendu, vendeur.abo),
  );
  const refus = await profilesApi.switchTo(vendeur.profil);
  check(refus.status === 403, "bascule sur le profil suspendu : 403", vu(refus));
  const renSusp = await subscriptionsApi.renew(vendeur.abo, { paymentMethod: "WAVE" });
  check(renSusp.status === 422, "renouveler un abonnement suspendu : 422", vu(renSusp));

  // ---- Admin : réactivation ----
  await essayer(() => login("ADMIN"));
  const rea = await adminApi.setProfileStatus(vendeur.profil, "ACTIVE");
  check(rea.ok && rea.data.profile?.status === "ACTIVE", "admin : profil Vendeur réactivé", vu(rea));
  const vueA = await attendre(
    () => adminApi.listProfiles(),
    (r) => r.data?.profiles?.find((x) => x.id === vendeur.profil)?.subscriptions?.[0]?.status === "ACTIVE",
  );
  check(
    vueA.data?.profiles?.find((x) => x.id === vendeur.profil)?.subscriptions?.[0]?.status === "ACTIVE",
    "admin : abonnement Vendeur de nouveau ACTIVE",
  );

  // ---- Titulaire : bascule rétablie, renouvellement ----
  await essayer(() => login(titulaire));
  const deNouveau = await attendre(
    () => profilesApi.switchTo(vendeur.profil),
    (r) => r.ok,
  );
  check(
    deNouveau.ok && deNouveau.data.activeProfile === "VENDEUR",
    "bascule Vendeur rétablie après réactivation",
    vu(deNouveau),
  );
  const ren = await subscriptionsApi.renew(vendeur.abo, { billingCycle: "YEARLY", paymentMethod: "WAVE" });
  const nouvel = ren.data?.subscription;
  check(
    ren.ok &&
      nouvel?.status === "PENDING_PAYMENT" &&
      nouvel.id !== vendeur.abo &&
      nouvel.billing_cycle === "YEARLY" &&
      nouvel.price_fcfa > 0,
    "renouvellement annuel : nouvel abonnement PENDING_PAYMENT (prix serveur)",
    vu(ren),
  );
  const ren2 = await subscriptionsApi.renew(vendeur.abo, { billingCycle: "MONTHLY", paymentMethod: "WAVE" });
  check(ren2.status === 409, "second renouvellement en attente : 409", vu(ren2));
  const encore = await profilesApi.switchTo(vendeur.profil);
  check(encore.ok, "pendant le renouvellement, la période payée reste utilisable (bascule)", vu(encore));
}
