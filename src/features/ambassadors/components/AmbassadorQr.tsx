/**
 * QR code et badge d'un ambassadeur : réglages « ambassadeur » de la brique officielle partagée
 * (`@/shared/components/OfficialQr`, aussi utilisée par les partenaires).
 * Le QR encode SON lien public de vérification + parrainage (`/ambassadeurs?amb=<MATRICULE>`).
 */
import {
  OfficialQr,
  downloadOfficialBadgePdf,
  downloadOfficialBadgePng,
  type OfficialBadgeInput,
} from "@/shared/components/OfficialQr";

export const AmbassadorQr = OfficialQr;

interface BadgeInput {
  canvas: HTMLCanvasElement | null;
  matricule: string;
  fullName: string;
  link: string;
}

const toBadge = ({ canvas, matricule, fullName, link }: BadgeInput): OfficialBadgeInput => ({
  canvas,
  code: matricule,
  name: fullName,
  link,
  title: "Ambassadeur officiel",
  codeLabel: "Matricule",
  scanHint: "Scannez pour vérifier l'ambassadeur",
  filePrefix: "QR_Ambassadeur",
});

/** Télécharge le badge QR en PNG. Renvoie false si l'image n'a pas pu être produite. */
export const downloadAmbassadorQrPng = (input: BadgeInput): boolean => downloadOfficialBadgePng(toBadge(input));

/** Télécharge le badge QR en PDF (format A6 portrait, prêt à imprimer). */
export const downloadAmbassadorQrPdf = (input: BadgeInput): Promise<boolean> =>
  downloadOfficialBadgePdf(toBadge(input));
