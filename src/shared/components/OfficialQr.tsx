/**
 * QR code officiel SEN AURA TECH + badge imprimable (PNG / PDF A6).
 * Une seule implémentation pour tous les membres vérifiables : ambassadeurs, partenaires…
 * Le QR encode le lien public de vérification ; l'emblème officiel est au centre (correction d'erreur H).
 */
import React, { forwardRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

export const OfficialQr = forwardRef<
  HTMLCanvasElement,
  { value: string; size?: number; className?: string; title?: string }
>(({ value, size = 512, className = "", title }, ref) => (
  <QRCodeCanvas
    ref={ref}
    value={value}
    size={size}
    level="H"
    marginSize={1}
    title={title}
    imageSettings={{
      src: "/brand/logo-mark.png",
      height: Math.round(size * 0.22),
      width: Math.round(size * 0.28),
      excavate: true,
    }}
    className={className}
    style={{ width: "100%", height: "auto" }}
  />
));
OfficialQr.displayName = "OfficialQr";

export interface OfficialBadgeInput {
  /** Canvas du QR déjà affiché (OfficialQr) */
  canvas: HTMLCanvasElement | null;
  /** Identifiant affiché et utilisé pour le nom du fichier (matricule, numéro de partenaire…) */
  code: string;
  /** Nom principal (personne ou entreprise) */
  name: string;
  /** Lien public de vérification encodé dans le QR */
  link: string;
  /** Titre du badge, ex. « AMBASSADEUR OFFICIEL », « PARTENAIRE OFFICIEL » */
  title: string;
  /** Libellé devant le code, ex. « Matricule », « Partenaire n° » */
  codeLabel: string;
  /** Ligne d'aide sous le code, ex. « Scannez pour vérifier l'ambassadeur » */
  scanHint: string;
  /** Ligne secondaire facultative (contact, secteur…) */
  subtitle?: string;
  /** Préfixe du fichier, ex. « QR_Ambassadeur » */
  filePrefix: string;
}

const NAVY = "#082850";
const GOLD = "#F4B917";

/** Badge imprimable : bandeau marine, filet or, QR, nom, code, lien (fond blanc). */
function renderBadge(input: OfficialBadgeInput): HTMLCanvasElement | null {
  const { canvas, code, name, link, title, codeLabel, scanHint, subtitle } = input;
  if (!canvas) return null;
  const W = 900;
  const H = subtitle ? 1230 : 1180;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, 170);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 170, W, 10);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 54px system-ui, sans-serif";
  ctx.fillText("SEN AURA TECH", W / 2, 88);
  ctx.fillStyle = GOLD;
  ctx.font = "700 28px system-ui, sans-serif";
  ctx.fillText(title.toUpperCase(), W / 2, 135);
  const q = 640;
  ctx.drawImage(canvas, (W - q) / 2, 230, q, q);
  ctx.fillStyle = NAVY;
  ctx.font = "800 46px system-ui, sans-serif";
  ctx.fillText(name.slice(0, 32), W / 2, 950);
  let y = 1005;
  if (subtitle) {
    ctx.fillStyle = "#4b5563";
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillText(subtitle.slice(0, 48), W / 2, y - 5);
    y += 50;
  }
  ctx.fillStyle = "#8a6a00";
  ctx.font = "700 38px system-ui, sans-serif";
  ctx.fillText(`${codeLabel} ${code}`, W / 2, y);
  ctx.fillStyle = "#4b5563";
  ctx.font = "400 24px system-ui, sans-serif";
  ctx.fillText(scanHint, W / 2, y + 60);
  ctx.font = "400 20px system-ui, sans-serif";
  ctx.fillText(link.replace(/^https?:\/\//, "").slice(0, 70), W / 2, y + 100);
  return out;
}

const fileBase = (input: OfficialBadgeInput) =>
  `${input.filePrefix}_SEN_AURA_TECH_${input.code.replace(/[^A-Z0-9-]/gi, "")}`;

/** Télécharge le badge en PNG. Renvoie false si l'image n'a pas pu être produite. */
export function downloadOfficialBadgePng(input: OfficialBadgeInput): boolean {
  try {
    const badge = renderBadge(input);
    if (!badge) return false;
    const a = document.createElement("a");
    a.href = badge.toDataURL("image/png");
    a.download = `${fileBase(input)}.png`;
    a.click();
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

/**
 * Télécharge le badge en PDF (format A6 portrait, prêt à imprimer).
 * La librairie PDF n'est chargée qu'à ce moment-là (elle n'alourdit pas les pages qui affichent un QR).
 */
export async function downloadOfficialBadgePdf(input: OfficialBadgeInput): Promise<boolean> {
  try {
    const badge = renderBadge(input);
    if (!badge) return false;
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
    const w = pdf.internal.pageSize.getWidth();
    const h = (w * badge.height) / badge.width;
    pdf.addImage(badge.toDataURL("image/png"), "PNG", 0, 0, w, Math.min(h, pdf.internal.pageSize.getHeight()));
    pdf.save(`${fileBase(input)}.pdf`);
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}
