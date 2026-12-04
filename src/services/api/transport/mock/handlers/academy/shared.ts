/** Faux serveur (academy) : outils communs aux routes, rangés dans core.ts (accès, réglages), seed.ts (données de démo) et mappers.ts (conversions en DTO). */
export type { AcademyCourse, AcademyEnrollment, AcademyDb } from "././core";
export {
  DAY,
  trainerShare,
  enrollmentShare,
  invalid,
  parse,
  isAdmin,
  courses,
  enrollments,
  hoursOf,
  trainerProfileRow,
  academySetting,
  instructorTitleOf,
  instructorNameOf,
  ownCourse,
  ownEnrollment,
  deleteCourse,
  nextCertificateNumber,
} from "././core";
export { SEED_VERSION, CURRICULA, ensureAcademySeed, route } from "././seed";
export {
  toCourseDTO,
  toMyEnrollment,
  toTrainerEnrollment,
  toCertificate,
  applyCourseFields,
  newCourse,
  earningsFor,
  profileDTO,
} from "././mappers";
