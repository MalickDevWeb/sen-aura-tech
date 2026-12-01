/**
 * Certificat officiel SEN AURA TECH — modèle unique (Academy, vérification publique, aperçu formateur / admin).
 *
 * Format fixe A4 paysage : 1123 × 794 px. Aucune classe « responsive » à l'intérieur : le rendu (et donc le PDF,
 * qui en est la photo exacte) est strictement le même sur téléphone, tablette et ordinateur.
 * Décors en SVG, polices intégrées au site (Cinzel, Great Vibes, Playfair Display) : rien ne dépend de l'appareil.
 * Le texte s'adapte au contexte : nom, formation (mots après « avec » en or), date, durée, mention,
 * formateur, icône de la rosette selon le domaine de la formation, QR de vérification.
 */
import React, { forwardRef } from "react";
import { useSystemConfig } from "@/config/system-config";
import { QRCodeCanvas } from "qrcode.react";
import { Brain, CalendarDays, Camera, Clock3, Code2, GraduationCap, Megaphone, Network, Palette, ShieldCheck, Sun } from "lucide-react";
import "@fontsource-variable/cinzel/wght.css";
import "@fontsource-variable/playfair-display/wght.css";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/great-vibes/latin-ext-400.css";

export const CERTIFICATE_WIDTH = 1123;
export const CERTIFICATE_HEIGHT = 794;

export interface OfficialCertificateData {
  /** Numéro du certificat (SAT-CERT-2026-0042) — imprimé et encodé dans le QR */
  number: string;
  studentName: string;
  courseTitle: string;
  /** Date ISO ou déjà rédigée (« 27 novembre 2026 ») */
  issueDate?: string;
  hoursCount?: number | string;
  /** « Mention Bien », « Très bien »… (vide : « Formation validée ») */
  mention?: string;
  instructorName?: string;
  /** Titre sous la signature (« Formatrice », « Formateur »…) */
  instructorTitle?: string;
  /** Catégorie de la formation (aide à choisir l'icône de la rosette) */
  category?: string;
  /** Mention « APERÇU » en filigrane (certificat non délivré) */
  preview?: boolean;
}

const NAVY = "#1d1b6b";
const NAVY_DEEP = "#13114f";
const SCRIPT = '"Great Vibes", cursive';
const ENGRAVED = '"Cinzel Variable", "Cinzel", serif';
const SERIF = '"Playfair Display Variable", "Playfair Display", Georgia, serif';
const SANS = "var(--font-display)";

/** Lien public de vérification (ouvre la page Academy et vérifie le numéro). */
export const certificateVerifyUrl = (number: string) => `https://www.senauratech.com/academy?certificat=${encodeURIComponent(number)}`;

function prettyDate(d?: string): string {
  if (!d) return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const t = Date.parse(d);
  return /^\d{4}-\d{2}-\d{2}/.test(d) && Number.isFinite(t) ? new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : d;
}

/** Icône de la rosette selon le domaine de la formation. */
function domainIcon(text: string) {
  const t = text.toLowerCase();
  if (/(web|react|next|javascript|typescript|python|code|logiciel|développ|programm|mobile|flutter|devops)/.test(t)) return Code2;
  if (/(solaire|énergie|energie|photovolta)/.test(t)) return Sun;
  if (/(vidéo|video|caméra|camera|surveillance)/.test(t)) return Camera;
  if (/(cyber|sécurité|securite)/.test(t)) return ShieldCheck;
  if (/(réseau|reseau|network|fibre|télécom)/.test(t)) return Network;
  if (/(\bia\b|intelligence|data|donnée)/.test(t)) return Brain;
  if (/(design|graph|ui|ux)/.test(t)) return Palette;
  if (/(marketing|communication|digital|réseaux sociaux)/.test(t)) return Megaphone;
  return GraduationCap;
}

/** Formation : les mots après « avec » (ou « : ») ressortent en or, comme sur le modèle. */
function CourseTitle({ title }: { title: string }) {
  const m = title.match(/^(.*?\s(?:avec|:)\s)(.+)$/i);
  if (!m) return <>{title}</>;
  return (
    <>
      {m[1]}
      {m[2].split(/(\s*(?:&|et|,)\s*)/).map((part, i) =>
        /^\s*(?:&|et|,)\s*$/.test(part) ? <React.Fragment key={i}>{part}</React.Fragment> : <span key={i} style={{ color: "#f5c542" }}>{part}</span>
      )}
    </>
  );
}

/* ---------------- Décors SVG ---------------- */

const GoldDefs = () => (
  <defs>
    <linearGradient id="cert-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fbe7a1" />
      <stop offset="0.35" stopColor="#e2b23c" />
      <stop offset="0.65" stopColor="#b7860f" />
      <stop offset="1" stopColor="#f3d27a" />
    </linearGradient>
    <linearGradient id="cert-gold-h" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#c9961e" />
      <stop offset="0.5" stopColor="#f7dc8a" />
      <stop offset="1" stopColor="#c9961e" />
    </linearGradient>
    <linearGradient id="cert-navy" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#3a37b0" />
      <stop offset="0.55" stopColor={NAVY} />
      <stop offset="1" stopColor={NAVY_DEEP} />
    </linearGradient>
    <linearGradient id="cert-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="0.55" stopColor="#f4f3fb" />
      <stop offset="1" stopColor="#e9e7f6" />
    </linearGradient>
    <radialGradient id="cert-seal" cx="0.4" cy="0.35" r="0.75">
      <stop offset="0" stopColor="#fff4c4" />
      <stop offset="0.45" stopColor="#e9bb45" />
      <stop offset="1" stopColor="#a87910" />
    </radialGradient>
  </defs>
);

/** Fond, rubans d'angle, circuits — une seule image vectorielle pleine page. */
const Backdrop = () => (
  <svg width={CERTIFICATE_WIDTH} height={CERTIFICATE_HEIGHT} viewBox={`0 0 ${CERTIFICATE_WIDTH} ${CERTIFICATE_HEIGHT}`} className="absolute inset-0" aria-hidden="true">
    <GoldDefs />
    <rect width="1123" height="794" fill="url(#cert-bg)" />
    {/* reflets lumineux */}
    <path d="M620 0 L760 0 L420 794 L300 794 Z" fill="#ffffff" opacity="0.55" />
    <path d="M820 0 L860 0 L560 794 L530 794 Z" fill="#ffffff" opacity="0.5" />

    {/* angle haut gauche */}
    <path d="M0 0 H340 C228 30 104 112 0 250 Z" fill="url(#cert-navy)" />
    <path d="M0 120 C60 70 120 30 190 0 H0 Z" fill="#4a47c9" opacity="0.35" />
    <path d="M0 278 C98 130 236 40 404 0" fill="none" stroke="url(#cert-gold)" strokeWidth="11" />
    <path d="M0 306 C112 148 258 52 446 0" fill="none" stroke="url(#cert-gold)" strokeWidth="2.2" opacity="0.85" />

    {/* angle haut droit : équerres or */}
    <path d="M1048 18 H1104 V74" fill="none" stroke="#c9961e" strokeWidth="2" />
    <path d="M1060 30 H1092 V62" fill="none" stroke="#c9961e" strokeWidth="1.2" />
    <path d="M1000 18 H1036 M1104 86 V112" stroke="#c9961e" strokeWidth="1.2" />

    {/* circuits à gauche */}
    <g stroke="#9fb3ea" strokeWidth="1.4" fill="none" opacity="0.75">
      <path d="M0 250 H70 L96 276 H150" />
      <path d="M0 278 H54 L84 308 H168" />
      <path d="M0 306 H40 L76 342 H122" />
      <path d="M0 336 H28 L60 368 H96 L118 390" />
      <path d="M0 364 H20 L44 388 H70" />
    </g>
    <g fill="#9fb3ea" opacity="0.8">
      {[
        [150, 276],
        [168, 308],
        [122, 342],
        [118, 390],
        [70, 388],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" />
      ))}
    </g>

    {/* vague bas gauche */}
    <path d="M0 540 C90 600 220 690 300 794 H0 Z" fill="url(#cert-navy)" />
    <path d="M0 640 C70 680 140 740 176 794 H0 Z" fill="#4a47c9" opacity="0.3" />
    <path d="M0 514 C104 578 244 676 336 794" fill="none" stroke="url(#cert-gold)" strokeWidth="11" />
    <path d="M0 488 C118 560 268 664 372 794" fill="none" stroke="url(#cert-gold)" strokeWidth="2.2" opacity="0.85" />
    <g fill="#5d7fd0" opacity="0.6">
      {Array.from({ length: 4 }).flatMap((_, r) => Array.from({ length: 4 }).map((__, c) => <circle key={`${r}-${c}`} cx={14 + c * 12} cy={584 + r * 12} r="1.6" />))}
    </g>

    {/* vague bas droite */}
    <path d="M640 794 C820 770 1010 684 1123 552 V794 Z" fill="url(#cert-navy)" />
    <path d="M860 794 C960 770 1060 720 1123 660 V794 Z" fill="#4a47c9" opacity="0.3" />
    <path d="M596 794 C800 760 996 670 1123 524" fill="none" stroke="url(#cert-gold)" strokeWidth="11" />
    <path d="M552 794 C780 748 984 654 1123 494" fill="none" stroke="url(#cert-gold)" strokeWidth="2.2" opacity="0.85" />

    {/* cadre or (filet double) */}
    <rect x="12" y="12" width="1099" height="770" rx="10" fill="none" stroke="url(#cert-gold)" strokeWidth="2.4" />
    <rect x="19" y="19" width="1085" height="756" rx="7" fill="none" stroke="#e6c35a" strokeWidth="0.9" opacity="0.8" />
  </svg>
);

/** Demi-couronne de laurier or (miroir pour le côté droit) : tige en arc, feuilles en amande par paires. */
const Laurel = ({ flip, className }: { flip?: boolean; className: string }) => {
  const P0 = [96, 152], P1 = [-14, 92], P2 = [64, 8];
  const at = (t: number) => [0, 1].map((k) => (1 - t) ** 2 * P0[k] + 2 * (1 - t) * t * P1[k] + t ** 2 * P2[k]);
  const tangent = (t: number) => {
    const dx = 2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]);
    const dy = 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]);
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  };
  // feuille en amande orientée vers -y (longueur 26)
  const leaf = (x: number, y: number, dir: number, key: string, size = 1) => (
    <path
      key={key}
      d="M0 0 C11 -6 12 -22 0 -31 C-12 -22 -11 -6 0 0 Z"
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(dir + 90).toFixed(1)}) scale(${size.toFixed(2)})`}
      fill="url(#cert-gold)"
      stroke="#9a6d08"
      strokeWidth="0.7"
    />
  );
  const leaves: React.ReactNode[] = [];
  for (let i = 0; i < 10; i++) {
    const t = 0.06 + i * 0.09;
    const [x, y] = at(t);
    const th = tangent(t);
    const size = 1.2 - i * 0.045;
    leaves.push(leaf(x, y, th - 42, `o${i}`, size), leaf(x, y, th + 42, `i${i}`, size * 0.9));
  }
  const [tx, ty] = at(1);
  leaves.push(leaf(tx, ty, tangent(1), "tip", 0.8));
  return (
    <svg viewBox="-30 -30 165 200" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <GoldDefs />
      <path d={`M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`} fill="none" stroke="#b9871a" strokeWidth="3" strokeLinecap="round" />
      {leaves}
    </svg>
  );
};

/** Sceau or central : dentelure, couronne de lauriers, emblème, nom, 5 étoiles en arc ; rubans marine. */
const Seal = () => {
  const points = Array.from({ length: 56 }, (_, i) => {
    const r = i % 2 ? 68 : 76;
    const a = (i / 56) * Math.PI * 2;
    return `${(80 + Math.cos(a) * r).toFixed(1)},${(80 + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
  // feuilles de la couronne (deux demi-cercles qui se rejoignent en bas)
  const wreath = Array.from({ length: 22 }, (_, i) => {
    const side = i < 11 ? -1 : 1;
    const k = i % 11;
    const a = ((100 + k * 15) * Math.PI) / 180;
    const x = 80 + side * Math.cos(a - Math.PI / 2) * 46;
    const y = 80 + Math.sin(a - Math.PI / 2) * -46 * -1;
    const rot = side * (k * 15 + 10);
    return <ellipse key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} rx="3" ry="7" transform={`rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})`} fill="#8a6206" opacity="0.85" />;
  });
  const stars = [-2, -1, 0, 1, 2].map((k) => {
    const a = ((90 + k * 14) * Math.PI) / 180;
    return (
      <text key={k} x={(80 + Math.cos(a) * 33).toFixed(1)} y={(80 + Math.sin(a) * 33 + 3).toFixed(1)} textAnchor="middle" fontSize="8.5" fill={NAVY}>
        ★
      </text>
    );
  });
  return (
    <svg viewBox="0 0 160 214" width="146" height="195" aria-hidden="true">
      <GoldDefs />
      <path d="M50 118 L24 206 L52 190 L68 212 L82 128 Z" fill={NAVY} stroke="url(#cert-gold)" strokeWidth="3" />
      <path d="M110 118 L136 206 L108 190 L92 212 L78 128 Z" fill={NAVY} stroke="url(#cert-gold)" strokeWidth="3" />
      <polygon points={points} fill="url(#cert-seal)" stroke="#a87910" strokeWidth="0.8" />
      <circle cx="80" cy="80" r="62" fill="none" stroke="#fff3c0" strokeWidth="2" opacity="0.9" />
      <circle cx="80" cy="80" r="57" fill="url(#cert-seal)" stroke="#9a6d08" strokeWidth="1.4" />
      <circle cx="80" cy="80" r="52" fill="none" stroke="#fff0b0" strokeWidth="0.8" opacity="0.8" />
      {wreath}
      <text x="80" y="100" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="8.8" fill={NAVY}>
        SEN AURA TECH
      </text>
      {stars}
    </svg>
  );
};

/** Rosette or (bas droite) : icône du domaine de la formation. */
const Rosette = ({ icon: Icon }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number; color?: string }> }) => (
  <div className="relative" style={{ width: 120, height: 170 }}>
    <svg viewBox="0 0 120 170" width="120" height="170" className="absolute inset-0" aria-hidden="true">
      <GoldDefs />
      <path d="M36 96 L18 166 L40 152 L52 168 L62 108 Z" fill="url(#cert-gold)" />
      <path d="M84 96 L102 166 L80 152 L68 168 L58 108 Z" fill="url(#cert-gold)" />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={60 + Math.cos(a) * 46} cy={62 + Math.sin(a) * 46} r="11" fill="url(#cert-gold)" />;
      })}
      <circle cx="60" cy="62" r="48" fill="url(#cert-gold)" />
      <circle cx="60" cy="62" r="38" fill={NAVY} stroke="#fff3c0" strokeWidth="2.5" />
    </svg>
    <span className="absolute flex items-center justify-center" style={{ left: 22, top: 24, width: 76, height: 76 }}>
      <Icon className="h-[38px] w-[38px]" strokeWidth={2.4} color="#ffffff" />
    </span>
  </div>
);

/* ---------------- Certificat ---------------- */

export const OfficialCertificate = forwardRef<HTMLDivElement, { data: OfficialCertificateData; id?: string; logoUrl?: string }>(({ data, id, logoUrl }, ref) => {
  const Icon = domainIcon(`${data.courseTitle} ${data.category ?? ""}`);
  // Signature : le formateur de la formation, sinon le signataire réglé par l'admin (Paramètres → Academy et certificats)
  const academy = useSystemConfig().academy;
  const signerName = data.instructorName?.trim() || academy?.certificateSignerName?.trim() || "";
  const signerTitle = data.instructorName?.trim() ? data.instructorTitle || "Formation SEN AURA Academy" : academy?.certificateSignerRole?.trim() || "SEN AURA Academy";
  const hours = data.hoursCount !== undefined && data.hoursCount !== "" && Number(data.hoursCount) > 0 ? `${data.hoursCount} heures` : "";
  const rawMention = data.mention?.trim().replace(/^mention\s*:?\s*/i, "Mention ") ?? "";
  const mention = !rawMention ? "Formation validée" : /formation valid/i.test(rawMention) ? rawMention : `Formation validée — ${rawMention}`;
  const info = [
    { icon: CalendarDays, label: "Date d'obtention :", value: prettyDate(data.issueDate) },
    hours && { icon: Clock3, label: "Durée :", value: hours },
    { icon: GraduationCap, label: "Mention :", value: mention },
  ].filter(Boolean) as { icon: typeof Clock3; label: string; value: string }[];

  return (
    <div
      ref={ref}
      id={id}
      data-theme="light"
      role="img"
      aria-label={`Certificat de réussite n° ${data.number} décerné à ${data.studentName} pour la formation ${data.courseTitle}`}
      className="relative overflow-hidden bg-white text-left"
      style={{ width: CERTIFICATE_WIDTH, height: CERTIFICATE_HEIGHT, color: NAVY, fontFamily: SANS }}
    >
      <Backdrop />

      {/* Filigrane d'aperçu */}
      {data.preview && (
        <p className="pointer-events-none absolute select-none" style={{ left: 0, right: 0, top: 330, textAlign: "center", transform: "rotate(-14deg)", fontFamily: ENGRAVED, fontWeight: 800, fontSize: 120, color: NAVY, opacity: 0.06, letterSpacing: 12 }}>
          APERÇU
        </p>
      )}

      {/* Logo */}
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo configuré dans l'administration, capturé dans le PDF
        <img src={logoUrl} alt="SEN AURA TECH" crossOrigin="anonymous" className="absolute object-contain object-left" style={{ left: 194, top: 36, height: 74, width: 420 }} />
      ) : (
        <div className="absolute flex items-center" style={{ left: 194, top: 34, height: 78 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
          <img src="/brand/logo-mark.png" alt="" aria-hidden="true" style={{ height: 70, width: 90, objectFit: "contain" }} />
          <span aria-hidden="true" style={{ margin: "0 18px 0 16px", width: 2, height: 62, background: "linear-gradient(#d9ab3b, #0b2160)" }} />
          <span>
            <span style={{ display: "block", fontFamily: SANS, fontWeight: 800, fontSize: 38, lineHeight: 1, letterSpacing: 0.5, color: NAVY }}>
              SEN <span style={{ color: "#e0a91f" }}>AURA</span> TECH
            </span>
            <span style={{ display: "block", marginTop: 8, fontFamily: SANS, fontWeight: 700, fontSize: 12.5, letterSpacing: 0.6, color: NAVY }}>
              TECHNOLOGIE • INNOVATION • SOLUTIONS
            </span>
          </span>
        </div>
      )}

      {/* Devise */}
      <div className="absolute text-center" style={{ left: 770, top: 30, width: 260, transform: "rotate(-5deg)" }}>
        <p style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 800, fontSize: 21.5, lineHeight: 1.15, color: NAVY }}>
          Apprendre aujourd'hui,
          <br />
          Innover demain !
        </p>
        <svg viewBox="0 0 220 14" width="220" height="14" className="mx-auto mt-1" aria-hidden="true">
          <GoldDefs />
          <path d="M4 10 C70 2 150 2 216 6" fill="none" stroke="url(#cert-gold)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>

      {/* Lauriers */}
      <div className="absolute" style={{ left: 84, top: 86, width: 140, height: 170 }}>
        <Laurel className="h-full w-full" />
      </div>
      <div className="absolute" style={{ left: 899, top: 86, width: 140, height: 170 }}>
        <Laurel flip className="h-full w-full" />
      </div>

      {/* Titre */}
      <div className="absolute" style={{ left: 190, top: 124, width: 743, height: 82 }}>
        <svg viewBox="0 0 743 82" width="743" height="82" className="absolute inset-0" aria-hidden="true">
          <GoldDefs />
          <path
            d="M44 3 H699 C712 3 718 10 724 18 C730 26 740 30 740 41 C740 52 730 56 724 64 C718 72 712 79 699 79 H44 C31 79 25 72 19 64 C13 56 3 52 3 41 C3 30 13 26 19 18 C25 10 31 3 44 3 Z"
            fill="url(#cert-navy)"
            stroke="url(#cert-gold)"
            strokeWidth="4"
          />
          <path d="M50 11 H693 C706 11 712 22 720 30 C726 36 730 38 730 41 C730 44 726 46 720 52 C712 60 706 71 693 71 H50 C37 71 31 60 23 52 C17 46 13 44 13 41 C13 38 17 36 23 30 C31 22 37 11 50 11 Z" fill="none" stroke="#e6c25d" strokeWidth="1.1" opacity="0.75" />
          <circle cx="12" cy="41" r="3.2" fill="#e6c25d" />
          <circle cx="731" cy="41" r="3.2" fill="#e6c25d" />
        </svg>
        <p className="absolute inset-0 flex items-center justify-center" style={{ fontFamily: ENGRAVED, fontWeight: 800, fontSize: 48, letterSpacing: 1, color: "#ffffff" }}>
          CERTIFICAT DE RÉUSSITE
        </p>
      </div>

      {/* Ruban « décerné avec fierté à » */}
      <div className="absolute" style={{ left: 316, top: 196, width: 491, height: 58 }}>
        <svg viewBox="0 0 491 58" width="491" height="58" className="absolute inset-0" aria-hidden="true">
          <GoldDefs />
          <path d="M0 14 H52 V58 H0 L16 36 Z" fill="#b9871a" />
          <path d="M491 14 H439 V58 H491 L475 36 Z" fill="#b9871a" />
          <path d="M30 4 H461 V48 H30 Z" fill="url(#cert-gold-h)" />
          <path d="M30 48 L52 58 V48 Z M461 48 L439 58 V48 Z" fill="#8c6511" />
        </svg>
        <p className="absolute flex items-center justify-center" style={{ left: 30, right: 30, top: 4, height: 44, fontFamily: ENGRAVED, fontWeight: 800, fontSize: 23, color: NAVY }}>
          DÉCERNÉ AVEC FIERTÉ À
        </p>
      </div>

      {/* Nom */}
      <p className="absolute text-center" style={{ left: 120, right: 120, top: 248, fontFamily: SCRIPT, fontSize: data.studentName.length > 26 ? 72 : 92, lineHeight: 1.15, color: NAVY, whiteSpace: "nowrap", WebkitTextStroke: `1.6px ${NAVY}` }}>
        {data.studentName}
      </p>

      {/* Filet + étoile */}
      <svg viewBox="0 0 640 24" width="640" height="24" className="absolute" style={{ left: 241, top: 350 }} aria-hidden="true">
        <GoldDefs />
        <path d="M0 13 H292" stroke="#d2a232" strokeWidth="3" />
        <path d="M348 13 H640" stroke="#d2a232" strokeWidth="3" />
        <path d="M320 1 L324.5 9.5 L334 10.5 L327 17 L329 26 L320 21 L311 26 L313 17 L306 10.5 L315.5 9.5 Z" fill="url(#cert-gold)" />
      </svg>

      <p className="absolute text-center" style={{ left: 0, right: 0, top: 371, fontFamily: SERIF, fontWeight: 500, fontSize: 26, color: NAVY_DEEP }}>
        Pour avoir suivi et validé avec succès la formation
      </p>

      {/* Formation */}
      <div className="absolute flex items-center justify-center" style={{ left: 120, width: 883, top: 414, height: 56, borderRadius: 28, background: `linear-gradient(90deg, ${NAVY_DEEP}, ${NAVY} 50%, ${NAVY_DEEP})`, border: "3px solid #d9ab3b", boxShadow: "0 0 0 1.5px #f3d98a inset" }}>
        <p className="px-8 text-center" style={{ fontFamily: SANS, fontWeight: 800, fontSize: data.courseTitle.length > 52 ? 23 : data.courseTitle.length > 40 ? 28 : 33, color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          <CourseTitle title={data.courseTitle} />
        </p>
      </div>

      <p className="absolute text-center" style={{ left: 160, right: 160, top: 480, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 21, lineHeight: 1.3, color: NAVY }}>
        Votre engagement, votre détermination et votre soif d'apprendre
        <br />
        sont la preuve de votre excellence.
      </p>

      {/* Bandeau d'informations */}
      <div className="absolute flex items-stretch" style={{ left: 140, width: 843, top: 542, height: 62, borderRadius: 31, background: "#fffdf7", border: "2px solid #d9ab3b", boxShadow: "0 4px 14px rgba(11,33,96,0.08)" }}>
        {info.map((it, i) => {
          const I = it.icon;
          return (
            <div key={it.label} className="flex items-center justify-center gap-3" style={{ flex: i === info.length - 1 && info.length > 2 ? 1.45 : 1, borderLeft: i ? "2px solid #e3c06a" : undefined, margin: "10px 0", padding: "0 10px" }}>
              <I className="h-[34px] w-[34px] shrink-0" strokeWidth={2.1} color={NAVY_DEEP} />
              <div style={{ lineHeight: 1.2 }}>
                <p style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 16.5, color: NAVY_DEEP }}>{it.label}</p>
                <p style={{ fontFamily: SANS, fontWeight: 700, fontSize: info.length > 2 && i === info.length - 1 ? 15 : 17.5, color: NAVY_DEEP, whiteSpace: "nowrap" }}>{it.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* QR + identité (sur la vague marine) */}
      <div className="absolute" style={{ left: 40, top: 622, width: 200 }}>
        <div style={{ width: 82, height: 82, padding: 6, background: "#ffffff", borderRadius: 6 }}>
          <QRCodeCanvas value={certificateVerifyUrl(data.number)} size={140} level="M" marginSize={0} style={{ width: 70, height: 70 }} />
        </div>
        <p style={{ marginTop: 6, fontWeight: 800, fontSize: 13.5, color: "#ffffff" }}>SEN AURA TECH</p>
        <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 12.5, color: "#ffffff" }}>Ensemble vers l'innovation</p>
        <p style={{ marginTop: 2, fontSize: 10, color: "#c9d6f5", letterSpacing: 0.3 }}>N° {data.number}</p>
      </div>

      {/* Signature */}
      {signerName && (
        <div className="absolute text-center" style={{ left: 232, top: 612, width: 210 }}>
          <svg viewBox="0 0 200 70" width="200" height="70" className="mx-auto" aria-hidden="true">
            <path
              d="M38 52 C52 30 62 10 70 8 C78 6 66 40 60 56 C74 30 92 14 98 20 C102 26 88 42 92 44 C100 46 112 24 118 26 C122 28 112 42 118 42 C126 42 132 30 138 30 C142 32 136 40 142 40 M24 60 C80 54 150 50 186 44"
              fill="none"
              stroke={NAVY}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div style={{ margin: "0 auto", height: 1.6, width: 206, background: NAVY }} />
          <p style={{ marginTop: 6, fontFamily: SANS, fontWeight: 800, fontSize: 19, color: NAVY, whiteSpace: "nowrap" }}>{signerName}</p>
          <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 15, color: NAVY, whiteSpace: "nowrap" }}>{signerTitle.length > 34 ? `${signerTitle.slice(0, 33)}…` : signerTitle}</p>
        </div>
      )}

      {/* Sceau */}
      <div className="absolute" style={{ left: 488, top: 598 }}>
        <Seal />
        {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
        <img src="/brand/logo-mark.png" alt="" aria-hidden="true" className="absolute object-contain" style={{ left: 50, top: 40, width: 46, height: 38 }} />
      </div>

      {/* Félicitations */}
      <div className="absolute text-center" style={{ left: 656, top: 634, width: 300, transform: "rotate(-7deg)" }}>
        <p style={{ fontFamily: SCRIPT, fontSize: 58, lineHeight: 1, color: NAVY, whiteSpace: "nowrap", WebkitTextStroke: `1.4px ${NAVY}` }}>Félicitations&nbsp;!</p>
        <svg viewBox="0 0 240 16" width="240" height="16" className="mx-auto" aria-hidden="true">
          <GoldDefs />
          <path d="M6 12 C80 2 170 2 234 8" fill="none" stroke="url(#cert-gold)" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Rosette du domaine */}
      <div className="absolute" style={{ left: 976, top: 604 }}>
        <Rosette icon={Icon} />
      </div>
    </div>
  );
});
OfficialCertificate.displayName = "OfficialCertificate";
