/**
 * Parcours « partenaires » : un client connecté dépose le formulaire public « Devenir partenaire » (fiche rattachée
 * à son compte) ; refus tant qu'elle n'est pas validée ; l'admin la valide, enregistre un projet apporté (commission
 * du barème), le fait passer LIVRE puis PAYE ; le partenaire voit son projet, sa commission, son solde ; ses retraits
 * sont plafonnés (solde, une seule demande en attente) ; l'admin rejette le retrait dans la file des paiements
 * (aucun argent versé) puis suspend la fiche (badge public inactif).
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

export default async function ({ jiti, check, login, deconnecter, nouveauCompte, etat }) {
  const { partnersApi } = await jiti.import("@/services/api/endpoints/partners.ts");
  const { paymentsApi } = await jiti.import("@/services/api/endpoints/payments.ts");
  const { baremesApi } = await jiti.import("@/services/api/endpoints/baremes.ts");
  const { partnerApplySchema, partnerPayoutRequestSchema } = await jiti.import(
    "@/services/api/contract/domains/quotes.ts",
  );
  const { partnerCommissionFor } = await jiti.import("@/domains/partenaires/index.ts");

  const compte = await essayer(() => nouveauCompte("CLIENT", "Recette Partenaire"));
  const bareme = await baremesApi.partenaire.list();
  check(bareme.ok && bareme.data.items.length > 0, "admin : barème des commissions partenaires lisible", vu(bareme));

  // ---- Candidat : formulaire public (connecté : fiche rattachée au compte) ----
  await essayer(() => login(compte));
  const sans = await partnersApi.me();
  check(
    sans.status === 404 && sans.error === "Aucune fiche partenaire n'est liée à ce compte.",
    "espace partenaire sans fiche : 404",
    vu(sans),
  );
  const form = partnerApplySchema.safeParse({
    name: "Recette Partenaire",
    email: `recette.part.${compte.phone}@exemple.sn`,
    phone: compte.phone,
    company: "Recette Apport SARL",
    city: "Saint-Louis",
    domain: "Apporteur d'affaires",
    motivation: "Recette : réseau de PME du Nord.",
  });
  check(form.success, "formulaire « Devenir partenaire » valide", JSON.stringify(form.error?.issues?.[0]));
  const cand = await partnersApi.apply(form.data);
  const partnerId = cand.data?.partnerId;
  check(
    cand.status === 201 && /^PART-\d{4}-\d{4}$/.test(partnerId ?? ""),
    `candidature déposée (${partnerId})`,
    vu(cand),
  );
  const doublon = await partnersApi.apply(form.data);
  check(
    doublon.status === 409 &&
      doublon.error === "Une candidature est déjà en cours d'étude pour ce téléphone ou cet e-mail.",
    "seconde candidature : 409",
    vu(doublon),
  );
  const fiche = await attendre(
    () => partnersApi.me(),
    (r) => r.ok,
  );
  check(
    fiche.ok && fiche.data.partner.id === partnerId && fiche.data.partner.status === "EN_ATTENTE",
    "ma fiche : EN_ATTENTE",
    vu(fiche),
  );
  const retraitTot = await partnersApi.requestPayout({
    amountFCFA: 5000,
    method: "WAVE",
    phone: `+221 ${compte.phone}`,
  });
  check(
    retraitTot.status === 403 && retraitTot.error === "Votre partenariat n'est pas encore validé.",
    "retrait avant validation : 403",
    vu(retraitTot),
  );
  const liste = await partnersApi.list();
  check(liste.status === 403, "candidat : liste des partenaires (admin) → 403", vu(liste));
  deconnecter();
  const badgeTot = await partnersApi.verify(partnerId ?? "x");
  check(badgeTot.status === 404, "badge public d'une fiche en attente : 404", vu(badgeTot));

  // ---- Admin : traitement de la candidature et projet ----
  await essayer(() => login("ADMIN"));
  const fiches = await attendre(
    () => partnersApi.list(),
    (r) => r.data?.partners?.some((p) => p.id === partnerId),
  );
  check(
    fiches.data?.partners?.find((p) => p.id === partnerId)?.userId === compte.id,
    "admin : fiche visible et rattachée au compte",
    vu(fiches),
  );
  const projet0 = {
    partnerId,
    title: "Recette Site e-commerce",
    clientName: "Recette Client Final",
    amountFCFA: 100000,
  };
  const tot = await partnersApi.createProject(projet0);
  check(
    tot.status === 409 && tot.error === "Ce partenaire n'est pas validé : impossible de lui rattacher un projet.",
    "projet pour une fiche non validée : 409",
    vu(tot),
  );
  const val = await partnersApi.setStatus(partnerId ?? "x", "VALIDE");
  check(val.ok && val.data.partner.status === "VALIDE", "admin : partenariat validé", vu(val));
  const refus = await partnersApi.setStatus(partnerId ?? "x", "REFUSE");
  check(refus.status === 409, "refuser une fiche validée : 409", vu(refus));
  const proj = await partnersApi.createProject(projet0);
  const projet = proj.data?.project;
  // Commission attendue : barème en vigueur publié par le serveur (tranche la plus haute dont le minimum est atteint).
  const tranches = bareme.data?.items?.[0]?.tiers ?? [];
  const taux = [...tranches].reverse().find((t) => projet0.amountFCFA >= t.minFCFA)?.ratePercent ?? 0;
  const com = Math.floor((projet0.amountFCFA * taux) / 100);
  check(
    proj.status === 201 && projet?.status === "EN_COURS" && projet.commissionFCFA === com,
    `projet enregistré (EN_COURS, commission du barème ${taux} % = ${com})`,
    `${vu(proj)} ${projet?.commissionFCFA}`,
  );
  const apercu = partnerCommissionFor(projet0.amountFCFA);
  check(
    apercu.amount === projet?.commissionFCFA,
    "aperçu de commission de l'écran (partnerCommissionFor) = commission enregistrée",
    `écran ${apercu.rate} % = ${apercu.amount}, serveur ${projet?.commissionFCFA}`,
  );
  const paye0 = await partnersApi.setProjectStatus(projet?.id ?? "x", "PAYE");
  check(paye0.status === 409, "projet EN_COURS → PAYE directement : 409", vu(paye0));
  const livre = await partnersApi.setProjectStatus(projet?.id ?? "x", "LIVRE");
  check(livre.ok && livre.data.project.status === "LIVRE", "projet livré", vu(livre));
  const paye = await partnersApi.setProjectStatus(projet?.id ?? "x", "PAYE");
  check(paye.ok && paye.data.project.status === "PAYE", "projet payé (commission acquise)", vu(paye));
  const annul = await partnersApi.setProjectStatus(projet?.id ?? "x", "ANNULE");
  check(annul.status === 409, "annuler un projet payé : 409", vu(annul));
  const statsAdm = await attendre(
    () => partnersApi.stats(partnerId),
    (r) => r.data?.stats?.availableFCFA === com,
  );
  check(
    statsAdm.data?.stats?.earnedCommissionFCFA === com && statsAdm.data.stats.paidCount === 1,
    `admin : statistiques du partenaire (${com} acquis)`,
    JSON.stringify(statsAdm.data?.stats),
  );
  const sansId = await partnersApi.stats();
  check(
    sansId.status === 400 && sansId.error === "Précisez le partenaire (?partnerId=).",
    "admin : statistiques sans partenaire → 400",
    vu(sansId),
  );

  // ---- Public : badge actif ----
  deconnecter();
  const badge = await attendre(
    () => partnersApi.verify(partnerId ?? "x"),
    (r) => r.ok && r.data.partner.active,
  );
  check(badge.ok && badge.data.partner.active === true, "badge public du partenaire validé : actif", vu(badge));

  // ---- Partenaire : projets, solde, retraits plafonnés ----
  await essayer(() => login(compte));
  const mesProjets = await partnersApi.projects();
  check(
    mesProjets.ok && mesProjets.data.projects.some((p) => p.id === projet?.id && p.status === "PAYE"),
    "partenaire : son projet PAYE",
    vu(mesProjets),
  );
  const autre = await partnersApi.projects("PART-2026-0001");
  check(
    autre.ok
      ? autre.data.projects.every((p) => p.partnerId === partnerId)
      : autre.status === 403 || autre.status === 404,
    "partenaire : ?partnerId d'un autre ignoré ou refusé",
    vu(autre),
  );
  const stats = await attendre(
    () => partnersApi.stats(),
    (r) => r.data?.stats?.availableFCFA === com,
  );
  check(
    stats.data?.stats?.availableFCFA === com,
    `partenaire : solde disponible ${com} FCFA`,
    JSON.stringify(stats.data?.stats),
  );
  const saisie = partnerPayoutRequestSchema.safeParse({ amountFCFA: "20000", method: "WAVE", phone: compte.phone });
  check(saisie.success, "formulaire de retrait valide");
  const trop = await partnersApi.requestPayout(saisie.data);
  check(
    trop.status === 409 &&
      /^Montant supérieur à votre solde disponible \(.*FCFA\)\.$/.test(trop.error ?? "") &&
      trop.error.replace(/\D/g, "") === String(com),
    "retrait au-delà du solde : 409 (plafond)",
    vu(trop),
  );
  const dem = await partnersApi.requestPayout({ ...saisie.data, amountFCFA: 5000 });
  const retrait = dem.data?.payout;
  check(
    dem.status === 201 && retrait?.status === "EN_ATTENTE" && retrait.amountFCFA === 5000,
    "retrait de 5 000 FCFA demandé",
    vu(dem),
  );
  const second = await partnersApi.requestPayout({ ...saisie.data, amountFCFA: 5001 });
  check(
    second.status === 409 && second.error === "Une demande de retrait est déjà en cours de traitement.",
    "seconde demande pendant la première : 409 (une seule demande en attente, barème de reversement)",
    vu(second),
  );
  const mesRetraits = await partnersApi.payouts();
  check(
    mesRetraits.ok && mesRetraits.data.payouts.some((p) => p.id === retrait?.id),
    "partenaire : retrait dans sa liste",
    vu(mesRetraits),
  );
  etat.part = {
    compte,
    partnerId,
    projet: projet?.id,
    retraits: [retrait?.id, second.data?.payout?.id].filter(Boolean),
  };

  // ---- Admin : rejet dans la file des paiements, suspension ----
  await essayer(() => login("ADMIN"));
  for (const id of etat.part.retraits) {
    const file = await attendre(
      () => paymentsApi.payouts({ origin: "PARTENAIRES" }),
      (r) => r.data?.payouts?.some((p) => p.requestId === id),
    );
    const ligne = file.data?.payouts?.find((p) => p.requestId === id);
    check(
      ligne?.status === "EN_ATTENTE" && ligne.beneficiaryRef === partnerId,
      `admin : retrait ${id} dans la file des reversements`,
      vu(file),
    );
    const rej = await paymentsApi.decidePayout(ligne?.id ?? "x", {
      decision: "REJETE",
      notes: "Recette : retrait de contrôle rejeté",
    });
    check(rej.ok && rej.data.payout.status === "REJETE", `admin : retrait ${id} rejeté`, vu(rej));
  }
  const vuAdm = await attendre(
    () => partnersApi.payouts(partnerId),
    (r) => r.data?.payouts?.length && r.data.payouts.every((p) => p.status === "REJETE"),
  );
  check(
    vuAdm.data?.payouts?.every((p) => p.status === "REJETE"),
    "partenaires : retraits marqués REJETE",
    vu(vuAdm),
  );
  const soldeRendu = await attendre(
    () => partnersApi.stats(partnerId),
    (r) => r.data?.stats?.availableFCFA === com,
  );
  check(
    soldeRendu.data?.stats?.availableFCFA === com,
    `après rejet : ${com} FCFA de nouveau disponibles`,
    JSON.stringify(soldeRendu.data?.stats),
  );
  const susp = await partnersApi.setStatus(partnerId ?? "x", "SUSPENDU");
  check(susp.ok && susp.data.partner.status === "SUSPENDU", "admin : partenariat suspendu", vu(susp));
  deconnecter();
  const inactif = await attendre(
    () => partnersApi.verify(partnerId ?? "x"),
    (r) => r.ok && r.data.partner.active === false,
  );
  check(inactif.ok && inactif.data.partner.active === false, "badge public : partenaire inactif", vu(inactif));
}
