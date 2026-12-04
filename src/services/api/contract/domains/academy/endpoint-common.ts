/** Contrat API, domaine c : propriétaire, erreurs communes et règles d'écriture des formations. */
import type { EndpointError } from "../../endpoints";

export const C = "c-academy-formateur" as const;
export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403_ROLE: EndpointError = {
  status: 403,
  when: "Rôle insuffisant, ou jeton « Voir comme » (écriture refusée)",
};
export const E403_OWNER: EndpointError = {
  status: 403,
  when: "La formation (ou l'inscription) appartient à un autre formateur",
};
export const E403_TRAINER_INACTIVE: EndpointError = {
  status: 403,
  when: "Profil formateur non actif (en attente de validation, abonnement expiré ou suspendu), sauf admin",
};
export const E409_ARCHIVED: EndpointError = { status: 409, when: "Formation archivée : plus modifiable ni publiable" };
export const E404_COURSE: EndpointError = { status: 404, when: "Formation introuvable" };
export const E400_COURSE: EndpointError = {
  status: 400,
  when: "Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin",
};

export const COURSE_WRITE_RULES =
  "Champs stockés : title, category, level, description, duration (+ durationHours déduit), priceFCFA, thumbnail/coverImage ou videoUrl, " +
  "mainMediaUrl, attachmentImages (≤ 3), curriculum (modules, ≤ 40), status. instructorName = nom affiché du profil FORMATEUR du propriétaire. " +
  "lessonsCount = nombre de modules.";
