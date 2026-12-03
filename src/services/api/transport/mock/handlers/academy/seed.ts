/** Academy (faux serveur) : programmes et données de démonstration, et enveloppe des routes. */
import { commit, db, type MockDbData } from "../../db";
import { type MockRoute } from "../../router";
import { type AcademyCourse, type AcademyDb, type AcademyEnrollment, DAY } from "./core";

/** Version des données de démo du domaine (la changer relance ensureAcademySeed, idempotente). */
export const SEED_VERSION = 2;

/* ------------------------------------------------------------------ */
/* Données de démo complémentaires                                     */
/* ------------------------------------------------------------------ */

export const CURRICULA: Record<string, string[]> = {
  "CRS-AS-001": [
    "Bases de React et JSX",
    "État, effets et hooks",
    "Routage et rendu serveur avec Next.js",
    "Formulaires et accessibilité",
    "Déploiement et performances",
  ],
  "CRS-AS-002": [
    "Python et Jupyter",
    "Pandas : nettoyer et explorer",
    "Visualisation avec Matplotlib",
    "Statistiques descriptives",
    "Premier modèle prédictif",
  ],
  "CRS-CB-001": [
    "Panorama des menaces",
    "Sécuriser postes et messagerie",
    "Paiements mobiles et fraude",
    "Sauvegardes et continuité",
    "Plan de réponse aux incidents",
  ],
  "CRS-CB-002": [
    "Fibre optique : principes",
    "Soudure et connectique",
    "Tests réflectométriques (OTDR)",
    "Baies de brassage",
    "VLAN et mise en service",
  ],
};

/** Idempotente : complète la base de démonstration (modules, statut de paiement, inscriptions terminées sans certificat). */
export function ensureAcademySeed(data: MockDbData): void {
  const d = data as AcademyDb;
  if (d.academySeedVersion === SEED_VERSION) return;
  const now = Date.now();
  for (const c of data.courses as AcademyCourse[]) {
    if (!c.curriculum && CURRICULA[c.id]) c.curriculum = CURRICULA[c.id];
    if (!c.createdAt) c.createdAt = new Date(now - 90 * DAY).toISOString();
  }
  for (const e of data.enrollments as AcademyEnrollment[]) {
    if (!e.paymentStatus) e.paymentStatus = "PAYE";
    if (e.certificateId && !e.certificateIssuedAt) {
      e.certificateIssuedAt = new Date(Date.parse(e.createdAt) + 30 * DAY).toISOString();
      e.certificateMention = "Formation validée — Mention Bien";
    }
  }
  // Une inscription terminée SANS certificat par formateur : permet de tester la délivrance.
  const extra: AcademyEnrollment[] = [
    {
      id: "ENR-C-101",
      userId: "usr-test-client",
      studentName: "Awa Ndiaye",
      courseId: "CRS-AS-002",
      progressPercent: 100,
      paymentStatus: "PAYE",
      createdAt: new Date(now - 35 * DAY).toISOString(),
    },
    {
      id: "ENR-C-102",
      userId: null,
      studentName: "Fatoumata Diouf",
      courseId: "CRS-CB-002",
      progressPercent: 100,
      paymentStatus: "PAYE",
      createdAt: new Date(now - 28 * DAY).toISOString(),
    },
  ];
  for (const e of extra) {
    if (data.courses.some((c) => c.id === e.courseId) && !data.enrollments.some((x) => x.id === e.id))
      data.enrollments.push(e);
  }
  if (!d.trainerPayouts) {
    d.trainerPayouts = data.users.some((u) => u.id === "usr-test-formateur-1")
      ? [
          {
            id: "TPO-001",
            trainerId: "usr-test-formateur-1",
            amountFCFA: 50000,
            method: "WAVE",
            phone: "+221 77 100 00 05",
            status: "PAYE",
            requestedAt: new Date(now - 20 * DAY).toISOString(),
            processedAt: new Date(now - 18 * DAY).toISOString(),
          },
        ]
      : [];
  }
  d.academySeedVersion = SEED_VERSION;
  commit();
}

/** Enveloppe : complète les données de démo avant chaque handler. */
export const route = (r: MockRoute): MockRoute => ({
  ...r,
  handler: (ctx) => {
    ensureAcademySeed(ctx.db);
    return r.handler(ctx);
  },
});

// Catalogue public (GET /api/courses, socle) : modules et statuts déjà présents dès le premier affichage.
if (typeof window !== "undefined") ensureAcademySeed(db());
