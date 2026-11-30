import React, { forwardRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";

/**
 * QR code personnel d'un ambassadeur : encode SON lien public de vérification + parrainage
 * (`/?tab=ambassadeur&amb=<MATRICULE>`), emblème officiel au centre (correction H).
 * Une seule implémentation pour l'espace ambassadeur (carte, kit) et l'administration.
 */
export const AmbassadorQr = forwardRef<HTMLCanvasElement, { value: string; size?: number; className?: string; title?: string }>(({ value, size = 512, className = "", title }, ref) => (
  <QRCodeCanvas
    ref={ref}
    value={value}
    size={size}
    level="H"
    marginSize={1}
    title={title}
    imageSettings={{ src: "/brand/logo-mark.png", height: Math.round(size * 0.22), width: Math.round(size * 0.28), excavate: true }}
    className={className}
    style={{ width: "100%", height: "auto" }}
  />
));
AmbassadorQr.displayName = "AmbassadorQr";

interface BadgeInput {
  canvas: HTMLCanvasElement | null;
  matricule: string;
  fullName: string;
  link: string;
}

const NAVY = "#082850";
const GOLD = "#F4B917";

/** Badge imprimable : QR + nom + matricule + lien (fond blanc, couleurs officielles). */
function renderBadge({ canvas, matricule, fullName, link }: BadgeInput): HTMLCanvasElement | null {
  if (!canvas) return null;
  const W = 900;
  const H = 1180;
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
  ctx.fillText("AMBASSADEUR OFFICIEL", W / 2, 135);
  const q = 640;
  ctx.drawImage(canvas, (W - q) / 2, 230, q, q);
  ctx.fillStyle = NAVY;
  ctx.font = "800 46px system-ui, sans-serif";
  ctx.fillText(fullName.slice(0, 32), W / 2, 950);
  ctx.fillStyle = "#8a6a00";
  ctx.font = "700 38px system-ui, sans-serif";
  ctx.fillText(`Matricule ${matricule}`, W / 2, 1005);
  ctx.fillStyle = "#4b5563";
  ctx.font = "400 24px system-ui, sans-serif";
  ctx.fillText("Scannez pour vérifier l'ambassadeur", W / 2, 1065);
  ctx.font = "400 20px system-ui, sans-serif";
  ctx.fillText(link.replace(/^https?:\/\//, "").slice(0, 70), W / 2, 1105);
  return out;
}

const fileBase = (matricule: string) => `QR_Ambassadeur_SEN_AURA_TECH_${matricule.replace(/[^A-Z0-9-]/gi, "")}`;

/** Télécharge le badge QR en PNG. Renvoie false si l'image n'a pas pu être produite. */
export function downloadAmbassadorQrPng(input: BadgeInput): boolean {
  try {
    const badge = renderBadge(input);
    if (!badge) return false;
    const a = document.createElement("a");
    a.href = badge.toDataURL("image/png");
    a.download = `${fileBase(input.matricule)}.png`;
    a.click();
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

/** Télécharge le badge QR en PDF (format A6 portrait, prêt à imprimer). */
export function downloadAmbassadorQrPdf(input: BadgeInput): boolean {
  try {
    const badge = renderBadge(input);
    if (!badge) return false;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
    const w = pdf.internal.pageSize.getWidth();
    const h = (w * badge.height) / badge.width;
    pdf.addImage(badge.toDataURL("image/png"), "PNG", 0, 0, w, Math.min(h, pdf.internal.pageSize.getHeight()));
    pdf.save(`${fileBase(input.matricule)}.pdf`);
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}
