/** Academy (mappers/academy.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const ac = await jiti.import("@/services/api/mappers/academy.ts");
const { certificatesApi } = await jiti.import("@/services/api/endpoints/certificates.ts");
const { trainerApi } = await jiti.import("@/services/api/endpoints/trainer.ts");

/* ---------------- Réponses « Rust / Postgres » ---------------- */
const rustCourse = {
  id: "CRS-9",
  title: "React avancé",
  category: "Développement Web & Mobile",
  instructor: "Aminata Sy",
  instructor_role: "Formatrice certifiée",
  instructor_avatar: null,
  level: "intermédiaire",
  duration: "36 h",
  duration_hours: "36",
  price_fcfa: "75000",
  rating: "4.8",
  students_count: "214",
  thumbnail: "https://x/c.webp",
  lessons_count: "42",
  certificate_provided: null,
  description: "Du composant au déploiement.",
  curriculum: [{ title: "Bases de React" }, { name: "Hooks" }, "Déploiement", ""],
  owner_id: "u5",
  status: "publie",
  created_at: "2026-12-01T00:00:00Z",
};
const course = ac.toCourse(rustCourse);
check(
  course.priceFCFA === 75000 && course.rating === 4.8 && course.durationHours === 36 && course.lessonsCount === 42,
  "formation : NUMERIC (texte) → nombres",
);
check(
  course.instructorName === "Aminata Sy" &&
    course.studentsEnrolled === 214 &&
    course.instructorRole === "Formatrice certifiée",
  "formation : forme Neon (instructor, students_count, instructor_role)",
);
check(
  course.level === "Intermédiaire" && course.category === "Développement Web & Mobile",
  "formation : niveau (casse corrigée), pôle libre conservé",
);
check(
  same(course.curriculum, ["Bases de React", "Hooks", "Déploiement"]),
  "formation : programme en objets { title } / { name } → titres",
);
check(
  course.certificateProvided === true && course.instructorAvatar === "",
  'formation : certificat par défaut, avatar null → ""',
);
const bare = ac.toCourse({ id: "CRS-0", level: "expert" });
check(
  bare.title === "Formation SEN AURA Academy" &&
    bare.instructorName === "Formateur SEN AURA" &&
    bare.category === "Autres" &&
    bare.level === "Tous niveaux",
  "formation : libellés de repli, niveau inconnu → Tous niveaux",
);

const tCourse = ac.toTrainerCourse({ ...rustCourse, enrollments_count: "3", attachment_images: ["https://x/1.png"] });
check(
  tCourse.status === "PUBLIE" &&
    tCourse.ownerId === "u5" &&
    tCourse.enrollmentsCount === 3 &&
    tCourse.instructor === "Aminata Sy" &&
    tCourse.studentsCount === 214,
  "formation formateur : statut, propriétaire, compteurs",
);
check(
  ac.toTrainerCourse({ id: "x", status: "archived" }).status === "BROUILLON",
  "formation formateur : statut inconnu → BROUILLON (jamais publiée par erreur)",
);

const rustEnrollment = {
  id: "ENR-9",
  course_id: "CRS-9",
  progress_percent: "40",
  payment_status: "paid",
  certificate_id: null,
  created_at: "2026-11-20T09:00:00Z",
  course: {
    id: "CRS-9",
    title: "React avancé",
    category: "Dev",
    level: "Avancé",
    instructor: "Aminata Sy",
    thumbnail: "",
    duration: "36 h",
    price_fcfa: "75000",
    status: "publie",
  },
};
const enr = ac.toMyEnrollment(rustEnrollment);
check(
  enr.progressPercent === 40 &&
    enr.course.priceFCFA === 75000 &&
    enr.course.instructorName === "Aminata Sy" &&
    enr.course.status === "PUBLIE",
  "inscription : snake_case, NUMERIC, formation embarquée",
);
check(
  enr.paymentStatus === "EN_ATTENTE",
  "inscription : paiement illisible (« paid ») → EN_ATTENTE (jamais un faux « payé »)",
);
check(
  ac.toMyEnrollment({ ...rustEnrollment, payment_status: "paye" }).paymentStatus === "PAYE",
  "inscription : PAYE en minuscules reconnu",
);
const tEnr = ac.toTrainerEnrollment({
  id: "E1",
  course_id: "C",
  course_title: "T",
  user_id: null,
  student_name: "Fatou",
  phone: "77",
  progress_percent: "100",
  payment_status: "gratuit",
  certificate_issued_at: 1764756000,
});
check(
  tEnr.userId === null &&
    tEnr.progressPercent === 100 &&
    tEnr.paymentStatus === "GRATUIT" &&
    tEnr.certificateIssuedAt === "2025-12-03T10:00:00.000Z",
  "inscrit (formateur) : userId null conservé, date epoch → ISO",
);

const earnings = ac.toTrainerEarnings({
  share_percent: "70",
  earned_fcfa: "105000",
  pending_fcfa: "0",
  paid_out_fcfa: "50000",
  requested_fcfa: "0",
  balance_fcfa: "55000",
  by_course: [{ course_id: "C", title: "T", paid_enrollments: "2", earned_fcfa: "105000" }],
  payouts: [
    {
      id: "P1",
      trainer_id: "u5",
      amount_fcfa: "50000",
      method: "orange_money",
      phone: "77",
      status: "processed",
      requested_at: "2026-11-01",
    },
  ],
});
check(
  earnings.balanceFCFA === 55000 &&
    earnings.byCourse[0].paidEnrollments === 2 &&
    earnings.payouts[0].amountFCFA === 50000,
  "honoraires : montants NUMERIC → nombres",
);
check(
  earnings.payouts[0].method === "ORANGE_MONEY" && earnings.payouts[0].status === "EN_ATTENTE",
  "versement : moyen (casse corrigée), statut inconnu → EN_ATTENTE",
);
const profile = ac.toTrainerProfile({
  display_name: "Aminata",
  hourly_rate_fcfa: "15000",
  certifications: ["AWS", 2026],
  status: "validated",
});
check(
  profile.hourlyRateFCFA === 15000 && same(profile.certifications, ["AWS", "2026"]) && profile.status === "PENDING",
  "profil formateur : tarif, certifications, statut inconnu → PENDING",
);
const cert = ac.toVerifiedCertificate({
  id: "c1",
  certificate_number: "SAT-CERT-2026-0042",
  student_name: "Awa",
  course_title: "T",
  mention: "Bien",
  hours_count: "36",
  issued_at: "2026-10-01",
  status: "revoked",
});
check(
  cert.certificateNumber === "SAT-CERT-2026-0042" &&
    cert.scoreOrMention === "Bien" &&
    cert.hoursCount === 36 &&
    cert.issueDate === "2026-10-01",
  "certificat : snake_case, alias mention / issued_at",
);

/* ---------------- Faux serveur : vérification, erreurs, aucune valeur perdue ---------------- */
logout();
const ok = await certificatesApi.verify("SAT-CERT-2026-0042");
check(
  ok.ok && ok.data.valid === true && ok.data.certificate?.certificateNumber === "SAT-CERT-2026-0042",
  "vérification : certificat authentique",
);
const ko = await certificatesApi.verify("SAT-CERT-1999-0000");
check(!ko.ok && ko.status === 404 && ko.data?.valid !== true, "vérification : numéro inconnu → 404, jamais « valide »");

const courses = (await call("GET", "/api/courses")).data.courses;
keeps(courses, courses.map(ac.toCourse), `catalogue public (${courses.length})`);
await login("771000001", "1111");
const mine = (await call("GET", "/api/courses/my-enrollments")).data.enrollments;
keeps(mine, mine.map(ac.toMyEnrollment), `mes formations (${mine.length})`);
await login("771000005", "5555");
const tCourses = (await call("GET", "/api/trainer/courses")).data.courses;
keeps(tCourses, tCourses.map(ac.toTrainerCourse), `formations du formateur (${tCourses.length})`);
const students = (await call("GET", "/api/trainer/students")).data.enrollments;
keeps(students, students.map(ac.toTrainerEnrollment), `inscrits du formateur (${students.length})`);
const prof = (await call("GET", "/api/trainer/profile")).data.profile;
keeps(prof, ac.toTrainerProfile(prof), "profil formateur");
const earn = (await call("GET", "/api/trainer/earnings")).data.earnings;
keeps(earn, ac.toTrainerEarnings(earn), `honoraires (${earn.payouts.length} versement(s))`);
const bad = await trainerApi.createCourse({ title: "x" });
check(
  !bad.ok && bad.status === 400 && !!bad.data?.fieldErrors && Object.keys(bad.data.fieldErrors).length > 0,
  "erreur 400 : fieldErrors transmis tels quels",
);
await login("771000009", "9999");
const all = (await call("GET", "/api/trainer/courses")).data.courses;
keeps(all, all.map(ac.toTrainerCourse), `formations (admin, ${all.length})`);
logout();
