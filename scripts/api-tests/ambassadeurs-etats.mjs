/**
 * Ambassadeurs, machines à états : complément d'une candidature (COMPLEMENT_DEMANDE → EN_ATTENTE), ambassadeur archivé
 * jamais réactivé (409 AmbassadeurArchive), commission acquise jamais ajustée (409 CommissionAcquise).
 */
const COMPLEMENT = "/api/v1/ambassadeurs/moi/candidature/complement";
const MARIAMA = "usr-test-partenaire";

export default async function ({ call, request, login, check, jiti }) {
  console.log("Ambassadeurs : complément, archivage, commission acquise");
  const { db, commit } = await jiti.import("@/services/api/transport/mock/db.ts");
  const admin = () => login("771000009", "9999");
  const mariama = () => login("771000008", "8888");
  const decide = (id, body) => request("POST", `/api/ambassadors/applications/${id}/status`, { body });

  /* ---------- Complément de candidature ---------- */
  await mariama();
  const hadApp = db().ambassadorApplications.some((a) => a.userId === MARIAMA);
  if (!hadApp) {
    const none = await request("POST", COMPLEMENT, { body: { complementMessage: "Voici mon complément." } });
    check(
      none.status === 404 && none.error === "Aucune candidature d'ambassadeur n'est associée à votre compte.",
      "sans candidature : 404",
      `${none.status} ${none.error}`,
    );
  }
  const dep = await request("POST", "/api/ambassadors/apply", {
    body: {
      fullName: "Mariama Diallo",
      email: "mariama.ambassade@example.sn",
      phone: "+221 77 555 41 08",
      country: "Sénégal",
      city: "Dakar",
      profession: "Consultante en communication",
      experience: "Huit ans de conseil auprès des PME de Dakar.",
      contactDomains: ["Commerce"],
      motivation: "Faire connaître SEN AURA TECH aux entreprises de mon réseau.",
    },
  });
  const appId = dep.data?.application?.id;
  check(dep.ok && !!appId, "candidature déposée avec la session (rattachée au compte)", dep.error);
  const tot = await request("POST", COMPLEMENT, { body: { complementMessage: "Trop tôt pour répondre." } });
  check(
    tot.status === 409 && tot.error === "Aucun complément n'est demandé sur votre candidature.",
    "EN_ATTENTE : complément refusé (409)",
  );
  await admin();
  const ask = await decide(appId, { status: "COMPLEMENT_DEMANDE", feedbackNotes: "Ajoutez votre profil LinkedIn." });
  check(ask.ok, "admin : complément demandé", ask.error);
  await mariama();
  const me = await call("GET", "/api/ambassadors/me");
  check(
    me.status === 404 && me.data?.applicationStatus === "COMPLEMENT_DEMANDE",
    "espace : statut COMPLEMENT_DEMANDE lu",
  );
  const bad = await request("POST", COMPLEMENT, { body: { complementMessage: "ok", linkedinUrl: "http://x.sn" } });
  check(
    bad.status === 400 && !!bad.data?.fieldErrors?.complementMessage && !!bad.data?.fieldErrors?.linkedinUrl,
    "réponse trop courte, lien non https : 400",
  );
  const sent = await request("POST", COMPLEMENT, {
    body: { complementMessage: "Voici mon profil LinkedIn.", linkedinUrl: "https://linkedin.com/in/mariama" },
  });
  check(
    sent.ok &&
      sent.data?.application?.status === "EN_ATTENTE" &&
      sent.data?.application?.linkedinUrl === "https://linkedin.com/in/mariama" &&
      sent.data?.message === "Complément envoyé : votre candidature est de nouveau en cours d'étude.",
    "complément envoyé : EN_ATTENTE, lien remplacé",
    sent.error,
  );
  check(
    (await request("POST", COMPLEMENT, { body: { complementMessage: "Encore." } })).status === 409,
    "une seule fois",
  );
  check(
    db().auditLog.some((l) => l.action === "ambassador.application.complement" && l.targetId === appId),
    "complément journalisé",
  );

  /* ---------- Ambassadeur archivé : plus de réactivation ---------- */
  await admin();
  const row = db().ambassadorApplications.find((a) => a.id === appId);
  if (row) row.archivedAt = new Date().toISOString();
  commit();
  const reac = await decide(appId, { status: "VALIDE" });
  check(
    reac.status === 409 && reac.error === "Cet ambassadeur a supprimé son compte : il ne peut plus être réactivé.",
    "archivé : validation refusée (409 AmbassadeurArchive)",
    `${reac.status} ${reac.error}`,
  );
  if (row) delete row.archivedAt;
  commit();

  /* ---------- Commission acquise : plus d'ajustement ---------- */
  const acquise = db().commissions.find((c) => c.status === "COMMISSION_VALIDEE" && c.prospectId);
  check(!!acquise, "une commission acquise existe (données de démo)");
  if (acquise) {
    const before = acquise.commissionAmountFCFA;
    const adj = await request("PUT", `/api/ambassadors/prospects/${acquise.prospectId}/status`, {
      body: { status: "PAYE", signedAmountFCFA: 9_000_000, commissionRatePercent: 50 },
    });
    check(
      adj.status === 409 && /déjà acquise/.test(adj.error ?? ""),
      "commission acquise : montant / taux refusés (409 CommissionAcquise)",
      `${adj.status} ${adj.error}`,
    );
    check(acquise.commissionAmountFCFA === before, "409 : montant de la commission inchangé");
  }
}
