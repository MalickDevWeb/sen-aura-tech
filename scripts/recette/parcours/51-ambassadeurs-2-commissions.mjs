/**
 * Parcours « ambassadeurs » (2/2) : l'ambassadeur déclare un prospect, le fait avancer (CONTACTE…), sans pouvoir le
 * passer « signé » / « payé » (réservé à l'admin) ; l'admin signe le contrat (commission) puis le marque payé
 * (commission acquise) ; l'ambassadeur voit son solde, ses demandes de retrait sont plafonnées (minimum, solde) ;
 * une demande valide réserve le montant ; l'admin la rejette (motif) et le montant revient au solde ; puis l'admin
 * suspend l'ambassadeur (carte publique inactive). Utilise etat.amb de la partie 1.
 */
const pause = () => new Promise((r) => setTimeout(r, 1500));
async function attendre(fn, ok, delai = 1500) {
  let r;
  for (let i = 0; i < 10; i++) {
    r = await fn();
    if (ok(r)) return r;
    await new Promise((fin) => setTimeout(fin, delai));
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

export default async function ({ jiti, request, check, login, deconnecter, telephone, etat }) {
  if (!etat.amb?.code) return check(false, "partie 1 des ambassadeurs absente (lancer le filtre « 51-ambassadeurs »)");
  const { ambassadorsApi } = await jiti.import("@/services/api/endpoints/ambassadors.ts");
  const S = await jiti.import("@/services/api/contract/domains/ambassadors.schemas.ts");
  const { compte, code, prospectFilleul } = etat.amb;

  // ---- Ambassadeur : prospects ----
  await essayer(() => login(compte));
  const saisie = S.prospectCreateSchema.safeParse({
    companyName: `Recette Société ${Date.now() % 100000}`,
    contactName: "Recette Gérant",
    phone: telephone(),
    email: "",
    sector: "Commerce",
    city: "Thiès",
    clientNeed: "Boutique en ligne et facturation",
    estimatedBudgetFCFA: "100000",
    source: "Bouche à oreille",
    notes: "",
  });
  check(saisie.success, "formulaire de prospect valide", JSON.stringify(saisie.error?.issues?.[0]));
  const cree = await ambassadorsApi.createProspect(saisie.data);
  const prospect = cree.data?.prospect;
  check(
    cree.ok && prospect?.status === "NOUVEAU" && prospect.ambassadorCode === code,
    "prospect déclaré (NOUVEAU, matricule de la session)",
    vu(cree),
  );
  const doublon = await ambassadorsApi.createProspect(saisie.data);
  check(
    doublon.status === 409 &&
      doublon.error === "Ce prospect est déjà enregistré dans le réseau." &&
      doublon.data?.conflict === true,
    "même prospect : 409 (conflit)",
    vu(doublon),
  );
  const contacte = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", { status: "CONTACTE" });
  check(contacte.ok && contacte.data.prospect.status === "CONTACTE", "étape CONTACTE", vu(contacte));
  const nego = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", { status: "NEGOCIATION" });
  check(nego.ok && nego.data.prospect.status === "NEGOCIATION", "étape NÉGOCIATION", vu(nego));
  const signe = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", {
    status: "PROJET_SIGNE",
    signedAmountFCFA: 100000,
  });
  check(
    signe.status === 403 && signe.error === "Le statut « Projet signé » est réservé à l'équipe SEN AURA TECH.",
    "ambassadeur : « Projet signé » → 403",
    vu(signe),
  );
  const paye = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", { status: "PAYE" });
  check(
    paye.status === 403 && paye.error === "Le statut « Payé » est réservé à l'équipe SEN AURA TECH.",
    "ambassadeur : « Payé » → 403",
    vu(paye),
  );
  const modif = await ambassadorsApi.updateProspect(prospect?.id ?? "x", { notes: "Recette : rendez-vous fixé" });
  check(
    modif.ok && modif.data.prospect.notes === "Recette : rendez-vous fixé",
    "modifier les notes du prospect",
    vu(modif),
  );
  const renom = await ambassadorsApi.updateProspect(prospect?.id ?? "x", { companyName: "Recette Autre Nom" });
  check(renom.status === 403, "renommer l'entreprise (réservé à l'admin) : 403", vu(renom));
  const autreCode = await ambassadorsApi.myProspects(code === "SAT-AMB-9999" ? "SAT-AMB-9998" : "SAT-AMB-9999");
  check(autreCode.status === 403, "prospects d'un autre matricule : 403", vu(autreCode));
  const filleulPerdu = prospectFilleul
    ? await ambassadorsApi.setProspectStatus(prospectFilleul, { status: "CONTACTE" })
    : null;
  check(filleulPerdu?.ok === true, "prospect du filleul : étape CONTACTE", vu(filleulPerdu));
  const vide = await ambassadorsApi.myCommissions(code);
  check(vide.ok && vide.data.summary.availableForWithdrawalFCFA === 0, "solde initial nul", vu(vide));
  const sansSolde = await ambassadorsApi.requestPayout({
    amountFCFA: 5000,
    payoutMethod: "WAVE",
    payoutPhone: `+221 ${compte.phone}`,
  });
  check(
    sansSolde.status === 400 && /solde disponible/.test(sansSolde.error ?? ""),
    "retrait sans solde : 400",
    vu(sansSolde),
  );

  // ---- Admin : signature et paiement du contrat ----
  await essayer(() => login("ADMIN"));
  const tous = await ambassadorsApi.allProspects(code);
  check(
    tous.ok && tous.data.prospects.some((p) => p.id === prospect?.id),
    "admin : prospects de l'ambassadeur",
    vu(tous),
  );
  const sAdm = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", {
    status: "PROJET_SIGNE",
    signedAmountFCFA: 100000,
    commissionRatePercent: 12,
  });
  check(
    sAdm.ok && sAdm.data.prospect.status === "PROJET_SIGNE" && sAdm.data.commission?.commissionAmountFCFA === 12000,
    "admin : projet signé, commission 12 000 FCFA",
    vu(sAdm),
  );
  const pAdm = await ambassadorsApi.setProspectStatus(prospect?.id ?? "x", { status: "PAYE" });
  check(pAdm.ok && pAdm.data.prospect.status === "PAYE", "admin : projet payé", vu(pAdm));
  const coms = await attendre(
    () => ambassadorsApi.allCommissions(),
    (r) => r.data?.commissions?.find((c) => c.prospectId === prospect?.id)?.status === "COMMISSION_VALIDEE",
  );
  check(
    coms.data?.commissions?.find((c) => c.prospectId === prospect?.id)?.status === "COMMISSION_VALIDEE",
    "admin : commission acquise (COMMISSION_VALIDEE)",
    vu(coms),
  );
  const pourAdmin = await ambassadorsApi.requestPayout({
    amountFCFA: 5000,
    payoutMethod: "WAVE",
    payoutPhone: `+221 ${compte.phone}`,
  });
  check(
    pourAdmin.status === 403 &&
      pourAdmin.error === "Les demandes de retrait sont faites par l'ambassadeur depuis son espace.",
    "admin : demander un retrait → 403",
    vu(pourAdmin),
  );

  // ---- Ambassadeur : solde et retraits plafonnés ----
  await essayer(() => login(compte));
  const solde = await attendre(
    () => ambassadorsApi.myCommissions(code),
    (r) => r.data?.summary?.availableForWithdrawalFCFA === 12000,
  );
  check(
    solde.data?.summary?.availableForWithdrawalFCFA === 12000 && solde.data.commissions.length >= 1,
    "solde disponible : 12 000 FCFA",
    JSON.stringify(solde.data?.summary),
  );
  const supprime = await ambassadorsApi.deleteProspect(prospect?.id ?? "x");
  check(supprime.status === 409 || supprime.status === 403, "supprimer un projet signé : refusé", vu(supprime));
  const tropPeu = await ambassadorsApi.requestPayout({
    amountFCFA: 4000,
    payoutMethod: "WAVE",
    payoutPhone: `+221 ${compte.phone}`,
  });
  check(
    tropPeu.status === 400 && /^Montant minimum/.test(tropPeu.error ?? ""),
    "retrait sous le minimum : 400",
    vu(tropPeu),
  );
  const trop = await ambassadorsApi.requestPayout({
    amountFCFA: 20000,
    payoutMethod: "WAVE",
    payoutPhone: `+221 ${compte.phone}`,
  });
  check(
    trop.status === 400 && /^Montant supérieur à votre solde disponible \(12.?000 FCFA\)\.$/.test(trop.error ?? ""),
    "retrait au-delà du solde : 400 (plafond)",
    vu(trop),
  );
  const dem = await ambassadorsApi.requestPayout({
    amountFCFA: 5000,
    payoutMethod: "WAVE",
    payoutPhone: `+221 ${compte.phone}`,
  });
  check(
    dem.ok && dem.data.payout.status === "EN_ATTENTE" && dem.data.summary.availableForWithdrawalFCFA === 7000,
    "retrait de 5 000 FCFA demandé (solde réservé : 7 000)",
    vu(dem),
  );

  // ---- Admin : rejet du retrait, puis suspension ----
  await essayer(() => login("ADMIN"));
  const idRetrait = dem.data?.payout?.id ?? "x";
  const motif = { decision: "REJETE", notes: "Recette : retrait de contrôle rejeté" };
  const ecran = await attendre(
    () => ambassadorsApi.processPayout(idRetrait, motif),
    (r) => r.status !== 409 || !/pas encore arrivée/.test(r.error ?? ""),
  );
  check(
    ecran.ok && ecran.data.payout.status === "REJETE",
    "admin : retrait rejeté depuis l'écran (ambassadorsApi.processPayout)",
    vu(ecran),
  );
  // Même décision avec l'en-tête Idempotency-Key (que la fonction de l'écran n'envoie pas) : la règle métier derrière.
  const chemin = `/api/ambassadors/payouts/${encodeURIComponent(idRetrait)}/process`;
  const rej = ecran.ok
    ? ecran
    : await attendre(
        () => request("POST", chemin, { body: motif, idempotencyKey: `recette-${Date.now()}-rej` }),
        (r) => r.status !== 409 || !/pas encore arrivée/.test(r.error ?? ""),
      );
  check(
    rej.ok && rej.data?.payout?.status === "REJETE",
    "admin : retrait rejeté (motif, avec Idempotency-Key)",
    vu(rej),
  );
  const deja = await request("POST", chemin, {
    body: { ...motif, notes: "Recette : second essai" },
    idempotencyKey: `recette-${Date.now()}-bis`,
  });
  check(
    deja.status === 409 && deja.error === "Cette demande de retrait a déjà été traitée.",
    "retrait déjà traité : 409",
    vu(deja),
  );
  // Rejet → paiements (ReversementRejete) → ambassadeurs (RETRAIT_REJETE) : deux sauts d'outbox, plus de 15 s observées.
  const apres = await attendre(
    () => ambassadorsApi.myCommissions(code),
    (r) => r.data?.summary?.availableForWithdrawalFCFA === 12000,
    4000,
  );
  check(
    apres.data?.summary?.availableForWithdrawalFCFA === 12000,
    "après rejet : 12 000 FCFA de nouveau disponibles (vue admin)",
    JSON.stringify(apres.data?.summary),
  );
  const stats = await ambassadorsApi.stats();
  check(stats.ok, "admin : statistiques du programme", vu(stats));
  const susp = await ambassadorsApi.decideApplication(etat.amb.application ?? "x", {
    status: "SUSPENDU",
    feedbackNotes: "Recette : fin de recette",
  });
  check(susp.ok && susp.data.application.status === "SUSPENDU", "admin : ambassadeur suspendu", vu(susp));
  deconnecter();
  const inactive = await attendre(
    () => ambassadorsApi.verify(code),
    (r) => r.ok && r.data.ambassador?.active === false,
  );
  check(inactive.ok && inactive.data.ambassador.active === false, "carte publique : ambassadeur inactif", vu(inactive));
}
