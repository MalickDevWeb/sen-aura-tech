/**
 * Academy, espace formateur : suppression d'une formation (définitive sans inscrit, archivée sinon), formation archivée
 * figée (409 FormationArchiveeFigee sur les 4 routes qui la modifient), profil formateur non actif (403 à la création
 * et à la publication, formations masquées du catalogue), travaux rendus non supprimables (409), correction.
 */
const TRAINER_B = "usr-test-formateur-2";
const IMAGE = "https://res.cloudinary.com/demo/image/upload/sample.jpg";
const ARCHIVED = "Cette formation est archivée : elle ne peut plus être modifiée ni publiée.";

export default async function ({ call, request, login, check, jiti }) {
  console.log("Academy : espace formateur");
  const { db, commit } = await jiti.import("@/services/api/transport/mock/db.ts");
  const trainerB = () => login("771000006", "6666");
  const create = (title, extra = {}) =>
    call("POST", "/api/trainer/courses", {
      title,
      duration: "4 semaines",
      priceFCFA: 0,
      mainMediaUrl: IMAGE,
      ...extra,
    });
  const catalog = async () => (await call("GET", "/api/courses")).data?.courses ?? [];
  const mine = async () => (await call("GET", "/api/trainer/courses")).data?.courses ?? [];

  /* ---------- Suppression sans inscrit : définitive ---------- */
  await trainerB();
  const c1 = (await create("Formation à supprimer")).data?.course;
  check(!!c1?.id, "formateur B : formation créée");
  const del1 = await request("DELETE", `/api/trainer/courses/${c1?.id}`);
  check(del1.ok && !del1.data?.archived, "sans inscrit : suppression définitive", del1.error);
  check(!db().courses.some((c) => c.id === c1?.id), "formation retirée de la base");

  /* ---------- Suppression avec inscrits : archivée, puis figée ---------- */
  const c2 = (await create("Réseaux : formation archivée")).data?.course;
  await login("771000008", "8888"); // Mariama
  const enr = await call("POST", "/api/courses/enroll", { courseId: c2?.id });
  check(enr.status === 201, "apprenante inscrite à la formation gratuite", enr.error);
  await trainerB();
  const del2 = await request("DELETE", `/api/trainer/courses/${c2?.id}`);
  check(del2.ok && del2.data?.archived === true, "avec inscrits : formation archivée (archived: true)", del2.error);
  check(!(await mine()).some((c) => c.id === c2?.id), "archivée : absente de « Mes formations »");
  check(!(await catalog()).some((c) => c.id === c2?.id), "archivée : absente du catalogue");
  const figee = [
    await call("PUT", `/api/trainer/courses/${c2?.id}`, { title: "Nouveau titre" }),
    await call("PUT", `/api/trainer/courses/${c2?.id}/modules`, { modules: [] }),
    await call("POST", `/api/trainer/courses/${c2?.id}/sessions`, {
      title: "Séance",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      durationMin: 60,
      link: "https://meet.google.com/abc-defg-hij",
    }),
  ];
  check(
    figee.every((r) => r.status === 409 && r.error === ARCHIVED),
    "archivée : formation, programme et séances refusés (409)",
    figee.map((r) => r.status).join(","),
  );
  await login("771000009", "9999");
  const adm = await call("PUT", `/api/courses/${c2?.id}`, { title: "Titre admin" });
  check(adm.status === 409 && adm.error === ARCHIVED, "archivée : modification par l'admin refusée (409)", adm.error);
  await login("771000008", "8888");
  check((await call("GET", `/api/classroom/${c2?.id}`)).ok, "archivée : l'inscrite garde sa salle de classe");

  /* ---------- Profil formateur non actif : ni création ni publication ---------- */
  const row = db().profiles.find((p) => p.user_id === TRAINER_B && p.profile_type === "FORMATEUR");
  check(!!row, "formateur B : profil FORMATEUR présent");
  await trainerB();
  const draft = (await create("Brouillon en attente", { status: "BROUILLON" })).data?.course;
  const published = (await mine()).find((c) => c.status === "PUBLIE");
  const status = row?.status;
  if (row) row.status = "PENDING";
  commit();
  const c3 = await create("Formation refusée");
  check(c3.status === 403 && /pas actif/.test(c3.error ?? ""), "non actif : création refusée (403)", c3.error);
  const pub = await call("PUT", `/api/trainer/courses/${draft?.id}`, { status: "PUBLIE" });
  check(pub.status === 403, "non actif : publication refusée (403)", `${pub.status}`);
  const brouillon = await call("PUT", `/api/trainer/courses/${draft?.id}`, { title: "Brouillon renommé" });
  check(brouillon.ok, "non actif : un brouillon reste modifiable", brouillon.error);
  check(
    !published || !(await catalog()).some((c) => c.id === published.id),
    "non actif : ses formations publiées sont masquées du catalogue",
  );
  if (row) row.status = status;
  commit();
  check(
    !!published && (await catalog()).some((c) => c.id === published.id),
    "profil réactivé : de retour au catalogue",
  );
  await request("DELETE", `/api/trainer/courses/${draft?.id}`);

  /* ---------- Travaux : rendu non supprimable, correction ---------- */
  await login("771000005", "5555"); // Aminata Sy, CRS-AS-001 (devoir rendu plus haut)
  const room = (await call("GET", "/api/trainer/courses/CRS-AS-001/classroom")).data?.classroom;
  const rendu = room?.assignments?.find((a) => a.kind === "DEVOIR");
  const refus = await request("DELETE", `/api/trainer/assignments/${rendu?.id}`);
  check(
    refus.status === 409 && refus.error === "Des apprenants ont déjà rendu ce travail : il ne peut plus être supprimé.",
    "travail déjà rendu : suppression refusée (409)",
    `${refus.status} ${refus.error}`,
  );
  const neuf = await call("POST", "/api/trainer/courses/CRS-AS-001/assignments", {
    kind: "DEVOIR",
    title: "Travail sans rendu",
    instructions: "Décrivez votre projet en quelques lignes.",
  });
  check(neuf.status === 201, "nouveau travail créé", neuf.error);
  check((await request("DELETE", `/api/trainer/assignments/${neuf.data?.assignment?.id}`)).ok, "sans rendu : supprimé");
  const subs = (await call("GET", "/api/trainer/courses/CRS-AS-001/submissions")).data?.submissions ?? [];
  const firstGraded = subs.findIndex((s) => s.status !== "RENDU");
  check(
    firstGraded === -1 || subs.slice(firstGraded).every((s) => s.status !== "RENDU"),
    "rendus à corriger en tête de liste",
  );
  const inconnu = await call("PUT", "/api/trainer/submissions/SUB-INCONNU/grade", { score: 10 });
  check(inconnu.status === 404 && inconnu.error === "Rendu introuvable.", "rendu inconnu : 404");
}
