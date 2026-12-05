/**
 * Parcours « ambassadeurs » (1/2) : un client connecté remplit le formulaire de candidature en 4 étapes (chaque étape
 * validée par son schéma, puis le corps de l'API comme l'interface) ; espace fermé tant que la candidature est à
 * l'étude ; l'admin la valide (matricule attribué) ; carte publique vérifiable ; un visiteur s'inscrit avec le code
 * de parrainage (referrerCode) ; le filleul apparaît comme prospect chez l'ambassadeur.
 * État transmis : etat.amb = { compte, code, filleul }.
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

export default async function ({ jiti, check, login, deconnecter, nouveauCompte, telephone, etat }) {
  const { ambassadorsApi } = await jiti.import("@/services/api/endpoints/ambassadors.ts");
  const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
  const S = await jiti.import("@/services/api/contract/domains/ambassadors.schemas.ts");

  const compte = await essayer(() => nouveauCompte("CLIENT", "Recette Ambassadeur"));
  await essayer(() => login(compte));
  const avant = await ambassadorsApi.me();
  check(
    avant.status === 404 && avant.data?.applicationStatus === null,
    "espace ambassadeur sans candidature : 404 (applicationStatus null)",
    vu(avant),
  );

  // ---- Formulaire en 4 étapes (mêmes schémas que l'écran) ----
  const form = {
    firstName: "Recette",
    lastName: "Ambassadeur",
    email: `recette.amb.${compte.phone}@exemple.sn`,
    phone: compte.phone,
    country: "Sénégal",
    city: "Dakar",
    termsAccepted: true,
    profession: "Commercial terrain",
    experience: "Cinq ans de prospection auprès des PME de Dakar.",
    linkedinUrl: "",
    portfolioUrl: "",
    contactDomains: ["Commerce", "BTP"],
    motivation: "Recette : je souhaite apporter des clients à SEN AURA TECH dans ma région.",
  };
  const etapes = S.APPLICATION_STEP_FIELDS.map(
    (champs) =>
      S.ambassadorApplicationFormSchema.pick(Object.fromEntries(champs.map((c) => [c, true]))).safeParse(form).success,
  );
  check(etapes.every(Boolean), "les 4 étapes du formulaire sont valides", JSON.stringify(etapes));
  const corps = S.ambassadorApplySchema.safeParse({
    fullName: `${form.firstName} ${form.lastName}`,
    email: form.email,
    phone: `+221 ${form.phone}`,
    country: form.country,
    city: form.city,
    profession: form.profession,
    experience: form.experience,
    skills: ["Négociation"],
    contactDomains: form.contactDomains,
    socialNetworks: { whatsapp: form.phone },
    motivation: form.motivation,
    cvUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
    githubUrl: "",
    avatarUrl: "",
  });
  check(corps.success, "corps de candidature conforme au schéma de l'API", JSON.stringify(corps.error?.issues?.[0]));
  const cand = await ambassadorsApi.apply(corps.data);
  check(
    cand.ok && cand.data.application?.status === "EN_ATTENTE" && !cand.data.application.ambassadorCode,
    "candidature déposée (EN_ATTENTE, sans matricule)",
    vu(cand),
  );
  const doublon = await ambassadorsApi.apply(corps.data);
  check(
    doublon.status === 409 &&
      doublon.error ===
        "Une candidature est déjà enregistrée pour ce téléphone ou cet email : elle est en cours d'étude.",
    "seconde candidature même téléphone : 409",
    vu(doublon),
  );
  const etude = await attendre(
    () => ambassadorsApi.me(),
    (r) => r.data?.applicationStatus === "EN_ATTENTE",
  );
  check(
    etude.status === 404 &&
      etude.data?.applicationStatus === "EN_ATTENTE" &&
      etude.error ===
        "Votre candidature d'ambassadeur est en cours d'étude : votre espace s'ouvrira dès sa validation.",
    "candidature rattachée au compte : espace fermé pendant l'étude",
    vu(etude),
  );
  const prospectTot = await ambassadorsApi.createProspect({
    companyName: "Recette Tôt",
    contactName: "Recette Contact",
    phone: "+221 70 000 00 01",
    sector: "Commerce",
    city: "Dakar",
    clientNeed: "Site vitrine",
  });
  check(
    prospectTot.status === 403 &&
      prospectTot.error === "Accès réservé aux ambassadeurs validés : votre candidature n'a pas encore été validée.",
    "déclarer un prospect avant validation : 403",
    vu(prospectTot),
  );
  const pasAdmin = await ambassadorsApi.applications();
  check(pasAdmin.status === 403, "candidat : liste des candidatures (admin) → 403", vu(pasAdmin));

  // ---- Admin : validation ----
  await essayer(() => login("ADMIN"));
  const liste = await attendre(
    () => ambassadorsApi.applications(),
    (r) => r.data?.applications?.some((a) => a.id === cand.data?.application?.id),
  );
  check(
    liste.data?.applications?.some((a) => a.id === cand.data?.application?.id),
    "admin : candidature dans la liste",
    vu(liste),
  );
  const motif = await ambassadorsApi.decideApplication(cand.data?.application?.id ?? "x", { status: "REFUSE" });
  check(
    motif.status === 400 && motif.error === "Indiquez le motif (5 caractères minimum).",
    "refus sans motif : 400",
    vu(motif),
  );
  const dec = await ambassadorsApi.decideApplication(cand.data?.application?.id ?? "x", {
    status: "VALIDE",
    tier: "SILVER",
    commissionRatePercent: 12,
    feedbackNotes: "Recette : bienvenue",
  });
  const code = dec.data?.application?.ambassadorCode;
  check(
    dec.ok && dec.data.application.status === "VALIDE" && /^[A-Z0-9-]{4,24}$/.test(code ?? ""),
    `candidature validée, matricule attribué (${code})`,
    vu(dec),
  );
  const refusApres = await ambassadorsApi.decideApplication(cand.data?.application?.id ?? "x", {
    status: "REFUSE",
    feedbackNotes: "Recette : test",
  });
  check(
    refusApres.status === 409 &&
      refusApres.error === "Cet ambassadeur a déjà été validé : utilisez la suspension pour désactiver son matricule.",
    "refuser un ambassadeur validé : 409",
    vu(refusApres),
  );

  // ---- Public : carte vérifiable, inscription parrainée ----
  deconnecter();
  const carte = await attendre(
    () => ambassadorsApi.verify(code ?? "x"),
    (r) => r.ok && r.data.ambassador?.active,
  );
  check(
    carte.ok && carte.data.ambassador.active && carte.data.ambassador.matricule === code,
    "vérification publique du matricule (actif)",
    vu(carte),
  );
  const inconnu = await ambassadorsApi.verify("SAT-AMB-INCONNU-99");
  check(inconnu.status === 404, "matricule inconnu : 404", vu(inconnu));
  const filleul = { phone: telephone(), pin: "4807" };
  const insc = await authApi.register({
    fullName: "Recette Filleul",
    phone: filleul.phone,
    pin: filleul.pin,
    role: "CLIENT",
    region: "Dakar",
    referrerCode: code,
  });
  check(
    insc.ok && insc.data.referrerAccepted === true,
    "inscription d'un visiteur avec le code de parrainage (referrerAccepted)",
    `${vu(insc)} ${insc.data?.referrerAccepted}`,
  );
  filleul.id = insc.data?.user?.id ?? insc.data?.account?.id;

  // ---- Ambassadeur : son espace et son filleul ----
  await essayer(() => login(compte));
  const moi = await attendre(
    () => ambassadorsApi.me(),
    (r) => r.ok,
  );
  check(
    moi.ok && moi.data.ambassador.ambassadorCode === code && moi.data.ambassador.commissionRatePercent === 12,
    "espace ambassadeur ouvert (matricule, taux 12 %)",
    vu(moi),
  );
  const chiffres = (t) => String(t ?? "").replace(/\D/g, "");
  const pros = await attendre(
    () => ambassadorsApi.myProspects(code ?? "x"),
    (r) => r.data?.prospects?.some((p) => chiffres(p.phone).endsWith(filleul.phone)),
  );
  const fp = pros.data?.prospects?.find((p) => chiffres(p.phone).endsWith(filleul.phone));
  check(!!fp && fp.status === "NOUVEAU", "filleul visible chez l'ambassadeur (prospect « parrainage »)", vu(pros));
  check(
    fp?.source === "Parrainage inscription" && fp?.sector === "Particulier",
    "prospect du filleul : source et secteur du parrainage",
    `${fp?.source} / ${fp?.sector}`,
  );
  etat.amb = { compte, code, filleul, prospectFilleul: fp?.id, application: cand.data?.application?.id };
}
