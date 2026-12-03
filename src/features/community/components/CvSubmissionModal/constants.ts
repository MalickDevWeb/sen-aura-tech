import { fileRule } from "@/shared/validation";

export const SPECIALITIES = [
  "Développement Web & Mobile",
  "Ingénierie Logicielle & ERP",
  "Énergie Solaire & Électricité",
  "Vidéosurveillance & Sécurité IA",
  "Réseaux, Télécoms & Fibre Optique",
  "Design UI/UX & Graphisme",
  "Marketing Digital & Vente B2B",
  "Autre domaine technique",
].map((v) => ({ value: v, label: v }));

export const LEVELS = [
  "Étudiant / Recherche de stage",
  "Junior (0-2 ans)",
  "Intermédiaire (2-4 ans)",
  "Senior (5 ans et +)",
  "Consultant / Freelance",
].map((v) => ({
  value: v,
  label: v,
}));

const MAX_CV_MB = 20;
export const cvFileSchema = fileRule(["application/pdf"], MAX_CV_MB, "Le CV");
/** Nom de fichier transmis comme simple libellé (caractères sûrs uniquement). */
export const safeFileName = (name: string) =>
  name
    .replace(/[^\p{L}\p{N}._ -]/gu, "_")
    .replace(/-{2,}/g, "-")
    .slice(0, 160) || "cv.pdf";
