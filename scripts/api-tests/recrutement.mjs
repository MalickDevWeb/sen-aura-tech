// Recrutement (api/contracts/v1/contenu.yaml) : offres (publique / équipe), dépôt de candidature (objet, offre,
// unicité e-mail + cible), liste filtrée et paginée, détail, décision (cycle), droits d'équipe (403).
const OFFERS = "/api/v1/contenu/admin/offres-recrutement";
const CVS = "/api/v1/contenu/admin/candidatures-cv";
const PUBLIC = "/api/v1/contenu/offres-recrutement";
const ADMIN = ["771000009", "9999"];
const got = (r) => `${r.status} ${r.error ?? ""}`;

const OFFER = {
  title: "Chargé·e de clientèle B2B",
  type: "EMPLOI",
  location: "Dakar",
  workMode: "HYBRIDE",
  description: "Suivi des comptes entreprises, devis et relances, en lien avec les pôles techniques.",
  profile: "Deux ans d'expérience commerciale, aisance à l'oral.",
};
const CANDIDATE = {
  fullName: "Ndeye Sall",
  email: "ndeye.sall@example.sn",
  phone: "77 123 45 67",
  speciality: "Marketing Digital & Vente B2B",
  experienceLevel: "Junior (0-2 ans)",
};

export default async function ({ call, login, check }) {
  console.log("Recrutement : offres, candidatures, décisions");
  await login(...ADMIN);

  /* ---------- Offres : brouillon invisible, publiée visible ---------- */
  const created = await call("POST", OFFERS, OFFER);
  const offer = created.data?.offer;
  check(created.status === 201 && offer?.status === "BROUILLON", "offre créée en brouillon (201)", got(created));
  const ids = async () => ((await call("GET", PUBLIC)).data?.offers ?? []).map((o) => o.id);
  check(!(await ids()).includes(offer?.id), "brouillon invisible du public");
  const draftCv = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    purpose: "OFFRE",
    offerId: offer?.id,
  });
  check(
    draftCv.status === 404 && draftCv.error === "Offre introuvable.",
    "candidature sur un brouillon : 404",
    got(draftCv),
  );

  const skip = await call("PUT", `${OFFERS}/${offer?.id}/statut`, { status: "POURVUE" });
  check(
    skip.status === 409 && skip.error === "Passage impossible de « Brouillon » à « Pourvue ».",
    "brouillon → pourvue : 409",
    got(skip),
  );
  const published = await call("PUT", `${OFFERS}/${offer?.id}/statut`, { status: "PUBLIEE" });
  check(published.ok && published.data.offer.publishedAt, "offre publiée", got(published));
  check((await ids()).includes(offer?.id), "offre publiée visible du public");
  const typed = await call("GET", `${PUBLIC}?type=STAGE`);
  check(typed.ok && typed.data.offers.every((o) => o.type === "STAGE"), "filtre public par type");
  const badType = await call("GET", `${PUBLIC}?type=CDI`);
  check(badType.status === 400 && badType.error === "Le filtre « type » n'est pas valide.", "type inconnu : 400");

  /* ---------- Dépôt : unicité par e-mail ET cible ---------- */
  const first = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    purpose: "OFFRE",
    offerId: offer?.id,
  });
  check(first.status === 201 && first.data?.submissionId, "candidature à l'offre (201)", got(first));
  const again = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    bioSkills: "Mise à jour de ma présentation.",
    purpose: "OFFRE",
    offerId: offer?.id,
  });
  check(
    again.status === 201 && again.data?.updated === true && again.data.submissionId === first.data?.submissionId,
    "même e-mail, même offre : mise à jour (updated: true)",
    got(again),
  );
  const other = (await call("GET", PUBLIC)).data?.offers.find((o) => o.id !== offer?.id);
  const second = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    purpose: "OFFRE",
    offerId: other?.id,
  });
  check(
    second.status === 201 && second.data.submissionId !== first.data?.submissionId,
    "même e-mail, autre offre : nouvelle (201)",
  );
  const volunteer = await call("POST", "/api/community/cv-submission", { ...CANDIDATE, purpose: "BENEVOLAT" });
  check(volunteer.status === 201, "même e-mail, bénévolat : nouvelle (201)", got(volunteer));
  const noOffer = await call("POST", "/api/community/cv-submission", { ...CANDIDATE, purpose: "OFFRE" });
  check(
    noOffer.status === 400 && noOffer.data?.fieldErrors?.offerId === "Choisissez l'offre visée.",
    "objet OFFRE sans offre : 400",
  );

  /* ---------- Liste filtrée, détail ---------- */
  const byOffer = await call("GET", `${CVS}?offerId=${offer?.id}`);
  check(
    byOffer.ok &&
      byOffer.data.total === 1 &&
      byOffer.data.submissions[0].email === CANDIDATE.email &&
      byOffer.data.pageSize === 20,
    "liste filtrée par offre",
    got(byOffer),
  );
  const byPurpose = await call("GET", `${CVS}?purpose=BENEVOLAT&q=ndeye`);
  check(
    byPurpose.ok && byPurpose.data.submissions.every((c) => c.purpose === "BENEVOLAT") && byPurpose.data.total >= 1,
    "filtre objet + recherche",
  );
  const badStatus = await call("GET", `${CVS}?status=ARCHIVEE`);
  check(
    badStatus.status === 400 && badStatus.error === "Le filtre « status » n'est pas valide.",
    "statut de filtre inconnu : 400",
  );
  const badPage = await call("GET", `${CVS}?page=0`);
  check(badPage.status === 400 && badPage.error === "Le filtre « page » n'est pas valide.", "page 0 : 400");
  const id = first.data?.submissionId;
  const detail = await call("GET", `${CVS}/${id}`);
  check(
    detail.ok && detail.data.submission.offerTitle === OFFER.title && detail.data.submission.status === "NOUVELLE",
    "détail (titre de l'offre recopié)",
  );
  const ghost = await call("GET", `${CVS}/CV-9999`);
  check(ghost.status === 404 && ghost.error === "Candidature introuvable.", "candidature inconnue : 404");

  /* ---------- Décision (cycle) ---------- */
  const kept = await call("PUT", `${CVS}/${id}/statut`, { status: "RETENUE", internalNote: "Très bon entretien." });
  check(
    kept.ok &&
      kept.data.submission.status === "RETENUE" &&
      kept.data.submission.internalNote === "Très bon entretien." &&
      kept.data.submission.decidedAt,
    "décision : retenue + note",
    got(kept),
  );
  const flip = await call("PUT", `${CVS}/${id}/statut`, { status: "REFUSEE" });
  check(
    flip.status === 409 && flip.error === "Passage impossible de « Retenue » à « Refusée ».",
    "retenue → refusée sans réexamen : 409",
    got(flip),
  );
  const back = await call("PUT", `${CVS}/${id}/statut`, { status: "EN_ETUDE", internalNote: "" });
  check(
    back.ok && back.data.submission.status === "EN_ETUDE" && !back.data.submission.internalNote,
    "réexamen : en étude, note effacée",
    got(back),
  );
  const reset = await call("PUT", `${CVS}/${id}/statut`, { status: "NOUVELLE" });
  check(reset.status === 400, "décision « nouvelle » : 400", got(reset));
  const kept2 = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    purpose: "OFFRE",
    offerId: offer?.id,
  });
  const after = await call("GET", `${CVS}/${id}`);
  check(kept2.data?.updated === true && after.data?.submission.status === "EN_ETUDE", "nouveau dépôt : statut conservé");
  const count = (await call("GET", OFFERS)).data?.offers.find((o) => o.id === offer?.id)?.applicationsCount;
  check(count === 1, "compteur de candidatures de l'offre", `${count}`);

  /* ---------- Offre fermée ---------- */
  const closed = await call("PUT", `${OFFERS}/${offer?.id}/statut`, { status: "FERMEE" });
  check(closed.ok && !(await ids()).includes(offer?.id), "offre fermée : retirée du public");
  const late = await call("POST", "/api/community/cv-submission", {
    ...CANDIDATE,
    purpose: "OFFRE",
    offerId: offer?.id,
  });
  check(
    late.status === 409 && late.error === "Cette offre n'accepte plus de candidatures.",
    "offre fermée : 409",
    got(late),
  );

  /* ---------- Droits ---------- */
  await login("771000012", "1111"); // membre de l'équipe (rôle Support : ni contenu.talents ni contenu.recrutement)
  const member = await call("GET", CVS);
  check(member.status === 403, "membre sans contenu.talents : 403", got(member));
  const memberOffer = await call("POST", OFFERS, OFFER);
  check(memberOffer.status === 403, "membre sans contenu.recrutement : 403", got(memberOffer));
  await login("771000002", "2222"); // prestataire
  const pro = await call("PUT", `${CVS}/${id}/statut`, { status: "RETENUE" });
  check(pro.status === 403 && pro.error === "Accès réservé à ce type de compte.", "prestataire : 403", got(pro));
}
