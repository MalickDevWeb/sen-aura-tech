/** Logo des documents : logo configuré (chargé pour jsPDF) et logo officiel dessiné en base64. */
import jsPDF from "jspdf";
import { documentLogoUrl } from "@/config/system-config";

/* ---------------- Logo des documents (configuré dans l'administration) ---------------- */

export let documentLogoCache: { url: string; data: string; w: number; h: number } | null = null;

/** Charge le logo configuré (ou officiel) en PNG pour jsPDF ; mis en cache. */
export async function loadDocumentLogo(): Promise<typeof documentLogoCache> {
  if (typeof window === "undefined") return null;
  const url = documentLogoUrl(undefined, "mark");
  if (documentLogoCache?.url === url) return documentLogoCache;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d")!.drawImage(img, 0, 0);
    documentLogoCache = { url, data: canvas.toDataURL("image/png"), w: img.naturalWidth, h: img.naturalHeight };
  } catch {
    documentLogoCache = null;
  }
  return documentLogoCache;
}

/** Dessine le logo dans la boîte (x, y, l, h) en gardant ses proportions. Faux si aucun logo chargé. */
export function drawDocumentLogo(pdf: jsPDF, x: number, y: number, boxW: number, boxH: number): boolean {
  const logo = documentLogoCache;
  if (!logo) return false;
  const ratio = Math.min(boxW / logo.w, boxH / logo.h);
  const w = logo.w * ratio;
  const h = logo.h * ratio;
  try {
    pdf.addImage(logo.data, "PNG", x + (boxW - w) / 2, y + (boxH - h) / 2, w, h);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates a high-definition PNG base64 representation of the official SEN AURA TECH logo emblem
 * with its metallic silver/gold 'A' geometry, orbital ring, and Senegal flag details.
 */
export function getSenAuraLogoBase64(size = 320): string {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const scale = size / 200;
    ctx.save();
    ctx.scale(scale, scale);

    // Background dark circle
    ctx.beginPath();
    ctx.arc(100, 100, 96, 0, Math.PI * 2);
    ctx.fillStyle = "#0B0F19";
    ctx.fill();
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Outer Gold Orbit Ring
    ctx.save();
    ctx.translate(100, 110);
    ctx.rotate((-22 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 0, 80, 24, 0, 0, Math.PI * 2);
    const orbitGrad = ctx.createLinearGradient(-80, 0, 80, 0);
    orbitGrad.addColorStop(0, "#FEF08A");
    orbitGrad.addColorStop(0.3, "#F59E0B");
    orbitGrad.addColorStop(0.7, "#D97706");
    orbitGrad.addColorStop(1, "#78350F");
    ctx.strokeStyle = orbitGrad;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = "rgba(245, 158, 11, 0.5)";
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.restore();

    // Left Silver Arm of 'A'
    ctx.beginPath();
    ctx.moveTo(90, 28);
    ctx.lineTo(38, 140);
    ctx.lineTo(62, 140);
    ctx.lineTo(90, 76);
    ctx.lineTo(105, 110);
    ctx.lineTo(80, 110);
    ctx.lineTo(75, 122);
    ctx.lineTo(112, 122);
    ctx.lineTo(120, 140);
    ctx.lineTo(144, 140);
    ctx.closePath();
    const silverGrad = ctx.createLinearGradient(38, 28, 144, 140);
    silverGrad.addColorStop(0, "#F8FAFC");
    silverGrad.addColorStop(0.35, "#CBD5E1");
    silverGrad.addColorStop(0.7, "#64748B");
    silverGrad.addColorStop(1, "#334155");
    ctx.fillStyle = silverGrad;
    ctx.fill();

    // Right Gold Arm of 'A'
    ctx.beginPath();
    ctx.moveTo(96, 28);
    ctx.lineTo(162, 140);
    ctx.lineTo(138, 140);
    ctx.lineTo(108, 80);
    ctx.closePath();
    const goldGrad = ctx.createLinearGradient(96, 28, 162, 140);
    goldGrad.addColorStop(0, "#FEF08A");
    goldGrad.addColorStop(0.3, "#F59E0B");
    goldGrad.addColorStop(0.7, "#D97706");
    goldGrad.addColorStop(1, "#78350F");
    ctx.fillStyle = goldGrad;
    ctx.fill();

    // Circuit Traces on Gold Arm
    ctx.strokeStyle = "#FEF08A";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(125, 90);
    ctx.lineTo(140, 90);
    ctx.moveTo(130, 105);
    ctx.lineTo(148, 105);
    ctx.moveTo(135, 120);
    ctx.lineTo(152, 120);
    ctx.stroke();

    // Glowing Nodes
    ctx.fillStyle = "#FEF08A";
    [
      [140, 90],
      [148, 105],
      [152, 120],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Africa Wireframe in Gold
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(85, 75);
    ctx.quadraticCurveTo(105, 70, 120, 80);
    ctx.quadraticCurveTo(128, 92, 122, 105);
    ctx.quadraticCurveTo(112, 118, 102, 128);
    ctx.quadraticCurveTo(98, 120, 90, 110);
    ctx.quadraticCurveTo(82, 98, 85, 75);
    ctx.stroke();
    ctx.setLineDash([]);

    // Senegal Point in Gold & Green
    ctx.fillStyle = "#008751";
    ctx.strokeStyle = "#FFCC00";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(78, 93, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Text "SEN"
    ctx.font = "900 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#008751";
    ctx.fillText("SEN", 100, 153);

    // Text "AURA TECH"
    ctx.font = "900 17px sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText("AURA ", 80, 172);
    ctx.fillStyle = "#F59E0B";
    ctx.fillText("TECH", 120, 172);

    // Senegal Flag Stripe at bottom
    ctx.fillStyle = "#008751";
    ctx.fillRect(35, 180, 43, 3.5);
    ctx.fillStyle = "#FFCC00";
    ctx.fillRect(78, 180, 44, 3.5);
    ctx.fillStyle = "#E8112D";
    ctx.fillRect(122, 180, 43, 3.5);

    ctx.restore();
    return canvas.toDataURL("image/png");
  } catch (e) {
    console.warn("Could not generate SEN AURA logo canvas:", e);
    return "";
  }
}
