/**
 * Parcours « abonnements » (1/2) : un client lit les formules, demande l'activation des profils Vendeur (payant, Wave),
 * Formateur (essai gratuit) et Prestataire ; refus métier ; profils PENDING chez identite ; paiement attendu créé par
 * paiements, initié par le titulaire (mode MANUEL, aucun opérateur), refusé à un autre compte ; l'admin confirme le
 * paiement (référence « RECETTE-… »), valide les profils et archive le profil Prestataire (paiement annulé).
 * État transmis à la partie 2 : etat.abo = { titulaire, intrus, vendeur, formateur }.
 */
const pause = () => new Promise((r) => setTimeout(r, 1500));
/** Réessaie `fn` (10 fois max, 1,5 s) jusqu'à `ok(r)` : effets asynchrones entre modules (outbox). */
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

export default async function ({ jiti, call, check, login, deconnecter, nouveauCompte, etat }) {
  const { subscriptionsApi } = await jiti.import("@/services/api/endpoints/abonnements.ts");
  const { profilesApi } = await jiti.import("@/services/api/endpoints/profiles.ts");
  const { paymentsApi } = await jiti.import("@/services/api/endpoints/payments.ts");
  const { adminApi } = await jiti.import("@/services/api/endpoints/admin.ts");
  const { baremesApi } = await jiti.import("@/services/api/endpoints/baremes.ts");

  const titulaire = await essayer(() => nouveauCompte("CLIENT", "Recette Abonné Multi-profils"));
  const intrus = await essayer(() => nouveauCompte("CLIENT", "Recette Abonné Intrus"));
  // Session ADMIN laissée par nouveauCompte : historique des tarifs (lecture seule, aucune publication).
  const tarifs = await baremesApi.tarifs.list();
  check(tarifs.ok && tarifs.data.items.length > 0, "admin : historique des tarifs des formules lisible", vu(tarifs));

  // ---- Visiteur : catalogue public ----
  deconnecter();
  const toutes = await subscriptionsApi.plans();
  check(toutes.ok && toutes.data.plans.length >= 9, "formules publiques lisibles sans session", vu(toutes));
  const vendeurs = await subscriptionsApi.plans("VENDEUR");
  const plan = vendeurs.data?.plans?.find((p) => p.id === "vendeur_starter");
  check(
    vendeurs.ok && vendeurs.data.plans.every((p) => p.profileType === "VENDEUR") && plan?.priceMonthlyFCFA > 0,
    "formules filtrées par type (Vendeur Starter, prix serveur)",
    vu(vendeurs),
  );
  const typeFaux = await call("GET", "/api/v1/abonnements/formules?profileType=CLIENT");
  check(
    typeFaux.status === 400 && typeFaux.error === "Type de profil invalide.",
    "type CLIENT au catalogue : 400",
    vu(typeFaux),
  );
  const formateur = (await subscriptionsApi.plans("FORMATEUR")).data?.plans?.find((p) => p.trialDays > 0);
  const pro = (await subscriptionsApi.plans("PROFESSIONAL")).data?.plans?.[0];

  // ---- Titulaire : demandes d'activation (corps construit comme profiles-store) ----
  await essayer(() => login(titulaire));
  const demande = (profileType, p, paymentMethod, infos = {}) =>
    profilesApi.requestActivation({
      profile: {
        id: `profile-${titulaire.id}-${profileType}`,
        profileType,
        status: "PENDING",
        displayName: `Recette ${profileType}`,
        bioOrDescription: "Profil de recette",
        region: "Dakar",
        ...infos,
      },
      subscription: {
        profileType,
        planId: p.id,
        planName: p.name,
        billingCycle: "MONTHLY",
        priceFCFA: 1,
        status: "PENDING_PAYMENT",
        expiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
        features: [],
        paymentMethod,
        activatedAt: new Date().toISOString(),
      },
    });
  const v = await demande("VENDEUR", plan, "WAVE", { companyOrBoutiqueName: "Recette Boutique" });
  const subV = v.data?.subscription;
  check(
    v.ok &&
      v.data.profile.profile_type === "VENDEUR" &&
      v.data.profile.status === "PENDING" &&
      subV?.status === "PENDING_PAYMENT",
    "demande Vendeur : profil PENDING + abonnement PENDING_PAYMENT",
    vu(v),
  );
  check(
    subV?.price_fcfa === plan.priceMonthlyFCFA,
    "prix recalculé par le serveur (1 FCFA envoyé ignoré)",
    subV?.price_fcfa,
  );
  const doublon = await demande("VENDEUR", plan, "WAVE");
  check(
    doublon.status === 409 &&
      doublon.error === "Une demande d'abonnement est déjà en attente de paiement pour ce profil.",
    "deuxième demande Vendeur en attente : 409",
    vu(doublon),
  );
  const client = await demande("CLIENT", plan, "WAVE");
  check(
    client.status === 400 && client.error === "Ce profil ne nécessite pas d'abonnement.",
    "profil CLIENT : 400",
    vu(client),
  );
  const autreType = await demande("PROFESSIONAL", plan, "WAVE");
  check(
    autreType.status === 400 && autreType.error === "Formule d'abonnement invalide.",
    "formule d'un autre type : 400",
    vu(autreType),
  );
  const f = await demande("FORMATEUR", formateur, "FREE", { academyName: "Recette Academy" });
  check(
    f.ok && f.data.subscription.price_fcfa === 0 && f.data.subscription.payment_method === "FREE",
    "demande Formateur en essai gratuit (0 FCFA)",
    vu(f),
  );
  const p = await demande("PROFESSIONAL", pro, "ORANGE_MONEY", { professionOrCategory: "Électricien" });
  check(p.ok && p.data.subscription.status === "PENDING_PAYMENT", "demande Prestataire (Orange Money)", vu(p));

  const v1 = await attendre(
    () => call("GET", "/api/v1/identite/comptes/moi/profils"),
    (r) => r.ok && (r.data?.profiles ?? []).filter((x) => x.status === "PENDING").length >= 3,
  );
  check(
    v1.ok && v1.data.profiles.filter((x) => x.status === "PENDING").length === 3,
    "3 profils PENDING chez identite (route v1)",
    vu(v1),
  );
  const liste = await profilesApi.list();
  const ligneV = liste.data?.profiles?.find((x) => x.profile_type === "VENDEUR");
  check(
    ligneV?.subscriptions?.[0]?.status === "PENDING_PAYMENT",
    "liste de l'interface : abonnement Vendeur en attente de paiement",
    vu(liste),
  );
  const bascule = await profilesApi.switchTo(v.data?.profile?.id ?? "x");
  check(
    bascule.status === 403 && bascule.error === "Ce profil n'est pas actif ou son abonnement n'est pas valide.",
    "bascule sur un profil PENDING : 403",
    vu(bascule),
  );
  const miens = await attendre(
    () => subscriptionsApi.mine(),
    (r) => r.ok && r.data.subscriptions.length >= 3,
  );
  check(miens.ok && miens.data.subscriptions.length === 3, "mes abonnements : 3 lignes", vu(miens));

  // Paiement de la formule Vendeur : paiement attendu créé par paiements (événement AbonnementDemande).
  const ini = await attendre(
    () => paymentsApi.initiate({ purpose: "SUBSCRIPTION", reference: subV?.id, method: "wave" }),
    (r) => r.status !== 404,
  );
  check(
    ini.ok &&
      ini.data.payment.status === "EN_ATTENTE" &&
      ini.data.payment.amountFCFA === plan.priceMonthlyFCFA &&
      ini.data.next.mode === "manual",
    "paiement initié par le titulaire (mode manuel, EN_ATTENTE, montant de la formule)",
    vu(ini),
  );
  const essai = await paymentsApi.initiate({
    purpose: "SUBSCRIPTION",
    reference: f.data?.subscription?.id,
    method: "wave",
  });
  check(essai.status === 404, "essai gratuit : aucun paiement attendu (404)", vu(essai));

  // ---- Intrus : ni paiement ni bascule sur les profils d'un autre ----
  await essayer(() => login(intrus));
  const autrui = await paymentsApi.initiate({ purpose: "SUBSCRIPTION", reference: subV?.id, method: "wave" });
  check(
    autrui.status === 403 && autrui.error === "Ce paiement ne concerne pas votre compte.",
    "intrus : payer l'abonnement d'un autre → 403",
    vu(autrui),
  );
  const voler = await profilesApi.switchTo(v.data?.profile?.id ?? "x");
  check(voler.status === 403, "intrus : bascule sur le profil d'un autre → 403", vu(voler));
  const tarifsIntrus = await baremesApi.tarifs.list();
  check(tarifsIntrus.status === 403, "intrus : tarifs d'administration → 403", vu(tarifsIntrus));

  // ---- Admin : confirmation du paiement, validation des profils, archivage du Prestataire ----
  await essayer(() => login("ADMIN"));
  const enAttente = await paymentsApi.adminList({ purpose: "SUBSCRIPTION" });
  const paiement = enAttente.data?.payments?.find((x) => x.objectReference === subV?.id);
  check(paiement?.status === "EN_ATTENTE", "admin : paiement de l'abonnement dans la file", vu(enAttente));
  if (!ini.ok) {
    // Diagnostic (lecture seule) : un moyen MANUEL sans numéro marchand (ni PAIEMENTS_NUMERO_MARCHAND) rend 422.
    const moyens = await paymentsApi.adminMethods();
    const sansNumero = (moyens.data?.methods ?? []).filter(
      (m) => m.enabled && m.mode === "MANUEL" && !m.merchantNumber,
    );
    check(
      !sansNumero.length,
      "configuration : chaque moyen MANUEL activé a un numéro marchand",
      sansNumero.map((m) => m.operator).join(", "),
    );
  }
  // Le titulaire n'a pas pu initier : l'admin valide quand même le paiement attendu (versement reçu hors plateforme).
  const conf = await paymentsApi.confirm(paiement?.id ?? "x", {
    operatorReference: `RECETTE-ABO-${Date.now()}`,
    note: "Recette : versement Wave vérifié",
  });
  check(
    conf.ok && conf.data.payment.status === "CONFIRME" && conf.data.payment.confirmedBy === "ADMIN",
    "admin : paiement confirmé (canal ADMIN)",
    vu(conf),
  );
  const profils = await attendre(
    () => adminApi.listProfiles(),
    (r) => r.ok && r.data.profiles.filter((x) => x.user_id === titulaire.id).length >= 3,
  );
  const siens = profils.data?.profiles?.filter((x) => x.user_id === titulaire.id) ?? [];
  check(siens.length === 3, "admin : les 3 profils du titulaire visibles", vu(profils));
  const admV = siens.find((x) => x.profile_type === "VENDEUR");
  check(
    admV?.subscriptions?.[0]?.status === "ACTIVE" || admV?.subscriptions?.[0]?.status === "PENDING_PAYMENT",
    "admin : abonnement Vendeur visible",
    admV?.subscriptions?.[0]?.status,
  );
  for (const [nom, id] of [
    ["Vendeur", v.data?.profile?.id],
    ["Formateur", f.data?.profile?.id],
  ]) {
    const ok = await adminApi.setProfileStatus(id ?? "x", "ACTIVE");
    check(ok.ok && ok.data.profile?.status === "ACTIVE", `admin : profil ${nom} validé (ACTIVE)`, vu(ok));
  }
  const arch = await adminApi.deleteProfile(p.data?.profile?.id ?? "x");
  check(arch.ok, "admin : profil Prestataire supprimé (archivé)", vu(arch));
  const annule = await attendre(
    () => paymentsApi.adminList({ purpose: "SUBSCRIPTION", status: "ALL" }),
    (r) => r.data?.payments?.find((x) => x.objectReference === p.data?.subscription?.id)?.status === "ANNULE",
  );
  const pPro = annule.data?.payments?.find((x) => x.objectReference === p.data?.subscription?.id);
  check(
    pPro?.status === "ANNULE" && !pPro.refundRequired,
    "archivage : paiement attendu du Prestataire annulé (sans remboursement)",
    pPro?.status,
  );
  const reactive = await adminApi.setProfileStatus(p.data?.profile?.id ?? "x", "ACTIVE");
  check(
    reactive.status === 409 && reactive.error === "Ce profil a été supprimé : le titulaire doit en refaire la demande.",
    "profil archivé : réactivation refusée (409)",
    vu(reactive),
  );

  etat.abo = {
    titulaire,
    intrus,
    vendeur: { profil: v.data?.profile?.id, abo: subV?.id },
    formateur: { profil: f.data?.profile?.id, abo: f.data?.subscription?.id },
  };
}
