/**
 * Visuel « réseaux sociaux » (1080 × 1080) personnalisé pour l'ambassadeur, dessiné sur canvas
 * avec le logo officiel et les couleurs de marque lues dans les tokens CSS (aucune couleur en dur).
 */

const token = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/** Famille de police réellement chargée pour une classe utilitaire (font-display / font-brand). */
function fontOf(className: string) {
  const el = document.createElement("span");
  el.className = className;
  el.style.position = "absolute";
  el.style.visibility = "hidden";
  document.body.appendChild(el);
  const family = getComputedStyle(el).fontFamily || "sans-serif";
  el.remove();
  return family;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export interface SocialVisualInput {
  name: string;
  code: string;
  referralLink: string;
  /** Canvas du QR code déjà rendu par qrcode.react */
  qrCanvas: HTMLCanvasElement | null;
}

export async function downloadSocialVisual({ name, code, referralLink, qrCanvas }: SocialVisualInput) {
  const S = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");

  const navy900 = token("--color-navy-900", "navy");
  const navy800 = token("--color-navy-800", "midnightblue");
  const gold500 = token("--color-gold-500", "goldenrod");
  const gold400 = token("--color-gold-400", "gold");
  const white = token("--color-on-strong", "white");
  const display = fontOf("font-display");
  const brand = fontOf("font-brand");

  // Fond marine, halo et filets or (rappel du bandeau de page)
  ctx.fillStyle = navy900;
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = navy800;
  ctx.beginPath();
  ctx.arc(120, S + 40, 460, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(S - 40, -60);
  ctx.rotate((35 * Math.PI) / 180);
  ctx.fillStyle = gold500;
  ctx.fillRect(0, 0, 46, 520);
  ctx.globalAlpha = 0.5;
  ctx.fillRect(70, 0, 14, 520);
  ctx.restore();

  // Logo officiel + logotype
  const logo = await loadImage("/brand/logo-mark-light.png");
  const logoH = 110;
  const logoW = (logo.width / logo.height) * logoH;
  ctx.drawImage(logo, 80, 80, logoW, logoH);
  ctx.textBaseline = "middle";
  ctx.font = `800 46px ${brand}`;
  const x0 = 80 + logoW + 26;
  ctx.fillStyle = white;
  ctx.fillText("SEN ", x0, 120);
  let x = x0 + ctx.measureText("SEN ").width;
  ctx.fillStyle = gold500;
  ctx.fillText("AURA", x, 120);
  x += ctx.measureText("AURA ").width;
  ctx.fillStyle = white;
  ctx.fillText("TECH", x, 120);
  ctx.font = `600 22px ${display}`;
  ctx.fillStyle = gold400;
  ctx.fillText("TECHNOLOGIE · INNOVATION · SOLUTIONS", x0, 168);

  // Accroche
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = white;
  ctx.font = `800 74px ${display}`;
  ["Un projet digital,", "solaire ou sécurité ?"].forEach((line, i) => ctx.fillText(line, 80, 360 + i * 90));
  ctx.fillStyle = gold500;
  ctx.font = `700 40px ${display}`;
  ctx.fillText("Je vous mets en relation avec", 80, 560);
  ctx.fillText("les experts SEN AURA TECH.", 80, 612);

  // Carte QR blanche
  const qrBox = 300;
  const qx = S - 80 - qrBox;
  const qy = 690;
  ctx.fillStyle = white;
  roundRect(ctx, qx, qy, qrBox, qrBox, 28);
  ctx.fill();
  if (qrCanvas) ctx.drawImage(qrCanvas, qx + 22, qy + 22, qrBox - 44, qrBox - 44);

  // Signature de l'ambassadeur
  ctx.fillStyle = gold500;
  ctx.fillRect(80, 742, 64, 6);
  ctx.fillStyle = white;
  ctx.font = `800 50px ${display}`;
  ctx.fillText(name, 80, 820, qx - 120);
  ctx.fillStyle = gold400;
  ctx.font = `600 30px ${display}`;
  ctx.fillText(`Ambassadeur officiel · ${code}`, 80, 870, qx - 120);
  ctx.fillStyle = white;
  ctx.globalAlpha = 0.8;
  ctx.font = `500 24px ${display}`;
  ctx.fillText("Scannez le code ou ouvrez :", 80, 940, qx - 120);
  ctx.fillText(referralLink.replace(/^https?:\/\//, ""), 80, 976, qx - 120);
  ctx.globalAlpha = 1;

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Export PNG impossible");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `visuel-ambassadeur-sen-aura-tech-${code}.png`;
  a.click();
  URL.revokeObjectURL(url);
}
