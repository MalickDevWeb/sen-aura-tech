/**
 * Parcours « Academy » 1/3 — un formateur crée sa formation (bannière téléversée sur Cloudinary, brouillon), la
 * structure (modules, leçons, séance en direct), la publie ; elle apparaît alors au catalogue public. Un second
 * formateur ne la voit pas et ne peut ni la modifier, ni la supprimer, ni ouvrir sa salle de classe.
 * Uniquement par les fonctions que l'interface appelle (trainerApi, classroomApi, catalogApi, uploadsApi).
 */
const attendre = () => new Promise((r) => setTimeout(r, 1500));
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Connexion qui patiente si la limite de connexions par adresse IP (10 / minute, commune) est atteinte. */
export async function connecter(login, qui) {
  for (let i = 0; ; i++) {
    try {
      return await login(qui);
    } catch (e) {
      if (i >= 6 || !String(e?.message).includes("Trop de requêtes")) throw e;
      await new Promise((r) => setTimeout(r, 15_000));
    }
  }
}

export default async function ({ jiti, call, login: brut, deconnecter, telephone, check, etat }) {
  const login = (qui) => connecter(brut, qui);
  const { trainerApi } = await jiti.import("@/services/api/endpoints/trainer.ts");
  const { classroomApi } = await jiti.import("@/services/api/endpoints/classroom.ts");
  const { catalogApi } = await jiti.import("@/services/api/endpoints/catalog.ts");
  const { uploadsApi } = await jiti.import("@/services/api/endpoints/uploads.ts");

  // Comptes créés par l'admin (route réelle, comme nouveauCompte, mais une seule connexion admin).
  await login("ADMIN");
  const creer = async (role, fullName) => {
    const phone = telephone();
    const r = await call("POST", "/api/v1/identite/admin/comptes", { fullName, phone, role });
    if (r.status !== 201) throw new Error(`création compte ${role} : ${r.status} ${r.error}`);
    return { id: r.data.user.id, phone, pin: r.data.initialPin, role };
  };
  const formateur = await creer("FORMATEUR", "Recette Formateur Academy A");
  const autre = await creer("FORMATEUR", "Recette Formateur Academy B");
  const client = await creer("CLIENT", "Recette Apprenant Academy");
  console.log(`        (comptes : A ${formateur.id}, B ${autre.id}, apprenant ${client.id})`);
  const a = (etat.academy = { formateur, autre, client });

  // Compte FORMATEUR créé par l'admin : profil validé d'office (ProfilValide → academy, événement asynchrone).
  await login(formateur);
  let profil;
  for (let i = 0; i < 10; i++) {
    profil = await trainerApi.getProfile();
    if (profil.data?.profile?.status === "ACTIVE") break;
    await attendre();
  }
  check(
    profil.ok && profil.data?.profile?.status === "ACTIVE",
    "profil formateur ACTIVE (créé par l'admin)",
    `${profil.status} ${profil.error ?? profil.data?.profile?.status}`,
  );
  const maj = await trainerApi.updateProfile({
    displayName: "Recette Formateur Academy A",
    domain: "Développement web",
    region: "Dakar",
    bio: "Formateur de recette.",
  });
  check(
    maj.ok && maj.data?.profile?.displayName === "Recette Formateur Academy A",
    "modifier son profil formateur",
    `${maj.status} ${maj.error}`,
  );

  // Bannière : signature serveur puis envoi direct à Cloudinary (comme CloudinaryDropzone).
  const blob = await (await fetch(PNG)).blob();
  const sig = await uploadsApi.sign({
    folder: "sen_aura_academy_courses",
    resourceType: "image",
    filename: "recette-academy.png",
    size: blob.size,
    mimeType: "image/png",
  });
  check(sig.ok && !!sig.data?.uploadUrl, "signature d'envoi de la bannière", `${sig.status} ${sig.error}`);
  let banniere = "/images/recette-academy.png";
  if (sig.ok) {
    const form = new FormData();
    form.append("file", blob, "recette-academy.png");
    for (const [k, v] of Object.entries({
      api_key: sig.data.apiKey,
      timestamp: String(sig.data.timestamp),
      signature: sig.data.signature,
      folder: sig.data.folder,
      public_id: sig.data.publicId,
    }))
      form.append(k, v);
    const envoi = await fetch(sig.data.uploadUrl, { method: "POST", body: form });
    const res = await envoi.json().catch(() => ({}));
    check(
      envoi.ok && !!res.secure_url,
      "bannière téléversée sur Cloudinary",
      `${envoi.status} ${res.error?.message ?? ""}`,
    );
    if (res.secure_url) banniere = res.secure_url;
    a.media = res.public_id;
    console.log(`        (média Cloudinary : ${res.public_id})`);
  }

  // Refus de saisie (400, messages du contrat).
  const base = {
    title: `Recette Formation Academy ${Date.now().toString(36)}`,
    category: "Développement Web & Mobile",
    level: "Débutant",
    description: "Formation créée par la recette réelle.",
    duration: "10 heures",
    priceFCFA: 10000,
  };
  const sansMedia = await trainerApi.createCourse({ ...base, status: "BROUILLON" });
  check(
    sansMedia.status === 400 && sansMedia.error === "Le média principal est obligatoire.",
    "création sans média principal : 400",
    `${sansMedia.status} ${sansMedia.error}`,
  );
  const titreCourt = await trainerApi.createCourse({ ...base, title: "R", mediaType: "image", mainMediaUrl: banniere });
  check(
    titreCourt.status === 400 && !!titreCourt.data?.fieldErrors?.title,
    "titre d'un caractère : 400 (fieldErrors.title)",
    `${titreCourt.status} ${titreCourt.error}`,
  );

  const cree = await trainerApi.createCourse({
    ...base,
    mediaType: "image",
    mainMediaUrl: banniere,
    curriculum: ["Les bases", "Mise en pratique"],
    status: "BROUILLON",
  });
  const course = cree.data?.course;
  check(
    cree.status === 201 && course?.status === "BROUILLON" && course?.ownerId === formateur.id,
    "créer la formation en brouillon (201, propriétaire = formateur)",
    `${cree.status} ${cree.error}`,
  );
  if (!course) return;
  a.course = course;
  check(
    course.priceFCFA === 10000 &&
      course.thumbnail === banniere &&
      course.instructorName === "Recette Formateur Academy A",
    "fiche : prix, bannière et nom du formateur",
    JSON.stringify({ p: course.priceFCFA, t: course.thumbnail, i: course.instructorName }),
  );

  // Structure : 2 modules, 2 leçons ; séance en direct.
  const modules = await classroomApi.saveModules(course.id, {
    modules: [
      {
        title: "Recette Module 1",
        lessons: [{ title: "Recette Leçon 1", type: "TEXTE", content: "Introduction.", resources: [] }],
      },
      {
        title: "Recette Module 2",
        lessons: [{ title: "Recette Leçon 2", type: "LIEN", url: "https://example.com/recette", resources: [] }],
      },
    ],
  });
  const lecons = modules.data?.modules?.flatMap((m) => m.lessons.map((l) => l.id)) ?? [];
  check(
    modules.ok && lecons.length === 2 && lecons.every(Boolean),
    "enregistrer la structure (2 modules, ids attribués)",
    `${modules.status} ${modules.error}`,
  );
  a.lecons = lecons;
  const demain = new Date(Date.now() + 86_400_000).toISOString();
  const seance = {
    title: "Recette Séance en direct",
    startsAt: demain,
    durationMin: 60,
    link: "https://meet.google.com/abc-defg-hij",
  };
  const lienRefuse = await classroomApi.createSession(course.id, { ...seance, link: "https://exemple.com/visio" });
  check(
    lienRefuse.status === 400 && lienRefuse.error === "Utilisez un lien Google Meet, Zoom, Jitsi ou Microsoft Teams.",
    "séance avec un lien non reconnu : 400",
    `${lienRefuse.status} ${lienRefuse.error}`,
  );
  const planifiee = await classroomApi.createSession(course.id, seance);
  check(
    planifiee.status === 201 && !!planifiee.data?.session?.id,
    "planifier une séance en direct (201)",
    `${planifiee.status} ${planifiee.error}`,
  );
  const classe = await classroomApi.trainerClassroom(course.id);
  check(
    classe.ok && classe.data?.classroom?.modules?.length === 2 && classe.data?.classroom?.sessions?.length === 1,
    "salle de classe du formateur : 2 modules, 1 séance",
    `${classe.status} ${classe.error}`,
  );

  // Brouillon : absent du catalogue public.
  deconnecter();
  const avant = await catalogApi.listCourses();
  check(
    avant.ok && !avant.data.courses.some((c) => c.id === course.id),
    "brouillon absent du catalogue public",
    avant.error,
  );

  await login(formateur);
  const publie = await trainerApi.updateCourse(course.id, { status: "PUBLIE" });
  check(
    publie.ok && publie.data?.course?.status === "PUBLIE",
    "publier la formation",
    `${publie.status} ${publie.error}`,
  );
  const mes = await trainerApi.listCourses();
  check(mes.ok && mes.data.courses.some((c) => c.id === course.id), "« Mes formations » du formateur", mes.error);

  // Un client n'a pas accès à l'espace formateur.
  await login(client);
  const espace = await trainerApi.createCourse({ ...base, mediaType: "image", mainMediaUrl: banniere });
  check(
    espace.status === 403 && espace.error === "Accès réservé à ce type de compte.",
    "client : création de formation refusée (403)",
    `${espace.status} ${espace.error}`,
  );
  deconnecter();
  let fiche;
  for (let i = 0; i < 10 && !fiche; i++) {
    const cat = await catalogApi.listCourses();
    fiche = cat.data?.courses?.find((c) => c.id === course.id);
    if (!fiche) await attendre();
  }
  check(!!fiche, "formation publiée visible au catalogue public (déconnecté)");
  check(
    fiche?.title === base.title && fiche?.priceFCFA === 10000 && fiche?.thumbnail === banniere,
    "fiche publique : titre, prix, bannière",
    JSON.stringify(fiche && { t: fiche.title, p: fiche.priceFCFA, i: fiche.thumbnail }),
  );
  check(!JSON.stringify(fiche ?? {}).includes(formateur.phone), "fiche publique sans téléphone du formateur");

  // Second formateur : ni vue, ni modification, ni suppression, ni salle de classe.
  await login(autre);
  const siennes = await trainerApi.listCourses();
  check(
    siennes.ok && !siennes.data.courses.some((c) => c.id === course.id),
    "second formateur : formation absente de sa liste",
    `${siennes.status} ${siennes.error}`,
  );
  const modif = await trainerApi.updateCourse(course.id, { title: "Recette Détournement" });
  check(
    modif.status === 403 && modif.error === "Cette formation appartient à un autre formateur.",
    "second formateur : modification refusée (403)",
    `${modif.status} ${modif.error}`,
  );
  const suppr = await trainerApi.deleteCourse(course.id);
  check(suppr.status === 403, "second formateur : suppression refusée (403)", `${suppr.status} ${suppr.error}`);
  const salle = await classroomApi.trainerClassroom(course.id);
  check(salle.status === 403, "second formateur : salle de classe refusée (403)", `${salle.status} ${salle.error}`);
  const inscrits = await trainerApi.listStudents(course.id);
  check(
    inscrits.status === 403 && inscrits.error === "Cette formation appartient à un autre formateur.",
    "second formateur : inscrits de la formation refusés (403)",
    `${inscrits.status} ${inscrits.error}`,
  );
}
