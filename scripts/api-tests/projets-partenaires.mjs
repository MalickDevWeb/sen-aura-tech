// Projets des partenaires : POST /api/v1/partenaires/admin/projets et PUT …/{id}/statut (contrat partenaires-v1).
const PATH = "/api/v1/partenaires/admin/projets";

export default async function ({ call, login, check }) {
  console.log("Projets partenaires");
  await login("771000008", "8888"); // Mariama, partenaire PART-001 (VALIDE)
  const before = (await call("GET", "/api/partners/stats")).data?.stats;
  const refused = await call("POST", PATH, {
    partnerId: "PART-001",
    title: "Test",
    clientName: "Client",
    amountFCFA: 1000,
  });
  check(refused.status === 403, "partenaire : création refusée (403)", `${refused.status}`);

  await login("771000009", "9999");
  const created = await call("POST", PATH, {
    partnerId: "PART-001",
    title: "Câblage réseau d'un cabinet médical",
    clientName: "Cabinet Santé Plus, Dakar",
    amountFCFA: 800000,
  });
  const project = created.data?.project;
  check(
    created.status === 201 && project?.status === "EN_COURS" && project.commissionFCFA === 120000,
    "admin : projet créé EN_COURS, commission du barème (15 %)",
    `${created.status} ${created.error} ${project?.commissionFCFA}`,
  );
  const pending = await call("POST", PATH, {
    partnerId: "PART-002",
    title: "Projet",
    clientName: "Client",
    amountFCFA: 5000,
  });
  check(
    pending.status === 409 &&
      pending.error === "Ce partenaire n'est pas validé : impossible de lui rattacher un projet.",
    "partenaire non validé : 409",
    `${pending.status} ${pending.error}`,
  );
  const ghost = await call("POST", PATH, {
    partnerId: "PART-999",
    title: "Projet",
    clientName: "Client",
    amountFCFA: 5000,
  });
  check(ghost.status === 404 && ghost.error === "Fiche partenaire introuvable.", "partenaire inconnu : 404");
  const tooMuch = await call("POST", PATH, {
    partnerId: "PART-001",
    title: "Projet",
    clientName: "Client",
    amountFCFA: 5000,
    commissionFCFA: 9000,
  });
  check(tooMuch.status === 400 && !!tooMuch.data?.fieldErrors?.commissionFCFA, "commission > montant : 400");

  const url = `${PATH}/${project?.id}/statut`;
  const skip = await call("PUT", url, { status: "PAYE" });
  check(
    skip.status === 409 && skip.error === "Ce changement de statut n'est pas permis pour ce projet.",
    "EN_COURS → PAYE sans livraison : 409",
    `${skip.status} ${skip.error}`,
  );
  const unknown = await call("PUT", url, { status: "ABANDONNE" });
  check(unknown.status === 400 && unknown.error === "Le statut n'est pas valide.", "statut inconnu : 400");
  const missing = await call("PUT", `${PATH}/PPRJ-INCONNU/statut`, { status: "LIVRE" });
  check(missing.status === 404 && missing.error === "Projet introuvable.", "projet inconnu : 404");
  const delivered = await call("PUT", url, { status: "LIVRE" });
  check(delivered.ok && delivered.data?.project?.status === "LIVRE", "projet livré", delivered.error);
  const paid = await call("PUT", url, { status: "PAYE" });
  check(paid.ok && paid.data?.project?.status === "PAYE", "projet payé", paid.error);
  const back = await call("PUT", url, { status: "LIVRE" });
  check(back.status === 409, "retour en arrière refusé (409)");

  await login("771000008", "8888");
  const projects = (await call("GET", "/api/partners/projects")).data?.projects || [];
  check(
    projects.some((p) => p.id === project?.id),
    "le partenaire voit le projet dans son espace",
  );
  const after = (await call("GET", "/api/partners/stats")).data?.stats;
  check(
    !!before && !!after && after.availableFCFA === before.availableFCFA + 120000,
    "commission payée ajoutée au solde disponible",
    `${before?.availableFCFA} → ${after?.availableFCFA}`,
  );

  // Projet LIVRE annulé par l'admin (client qui ne paie jamais) ; projet PAYE : annulation refusée
  await login("771000009", "9999");
  check((await call("PUT", url, { status: "ANNULE" })).status === 409, "projet payé : annulation refusée (409)");
  const second = (
    await call("POST", PATH, {
      partnerId: "PART-001",
      title: "Site vitrine",
      clientName: "Boutique Ndar",
      amountFCFA: 90000,
    })
  ).data?.project;
  const url2 = `${PATH}/${second?.id}/statut`;
  await call("PUT", url2, { status: "LIVRE" });
  const dropped = await call("PUT", url2, { status: "ANNULE" });
  check(dropped.ok && dropped.data?.project?.status === "ANNULE", "projet livré annulé par l'admin", dropped.error);

  // Cycle de la fiche partenaire : seules les transitions permises (409 TransitionPartenaireInterdite sinon)
  const STATUS = (id) => `/api/partners/${id}/status`;
  const NOT_ALLOWED =
    "Ce changement de statut n'est pas permis pour cette fiche (une fiche refusée est définitive ; seule une fiche validée peut être suspendue).";
  const suspendPending = await call("PUT", STATUS("PART-002"), { status: "SUSPENDU" });
  check(suspendPending.status === 409 && suspendPending.error === NOT_ALLOWED, "EN_ATTENTE → SUSPENDU : 409");
  const refuseValid = await call("PUT", STATUS("PART-001"), { status: "REFUSE" });
  check(refuseValid.status === 409 && refuseValid.error === NOT_ALLOWED, "VALIDE → REFUSE : 409");
  const same = await call("PUT", STATUS("PART-001"), { status: "VALIDE" });
  check(same.ok && same.data?.partner?.status === "VALIDE", "même statut : sans effet");
  const suspended = await call("PUT", STATUS("PART-001"), { status: "SUSPENDU" });
  const restored = await call("PUT", STATUS("PART-001"), { status: "VALIDE" });
  check(
    suspended.data?.partner?.status === "SUSPENDU" && restored.data?.partner?.status === "VALIDE",
    "VALIDE → SUSPENDU → VALIDE",
  );
  const anonymized = await call("PUT", STATUS("PART-003"), { status: "VALIDE" });
  check(
    anonymized.status === 409 &&
      anonymized.error === "Cette fiche a été anonymisée (compte supprimé) et ne peut plus changer.",
    "fiche anonymisée : 409",
    `${anonymized.status} ${anonymized.error}`,
  );
}
