/** Certificat officiel : ornements (titre, dorures, fond, lauriers, sceau, rosette). */
import React from "react";
import { CERTIFICATE_HEIGHT, CERTIFICATE_WIDTH, NAVY, NAVY_DEEP } from "./theme";

/** Formation : les mots après « avec » (ou « : ») ressortent en or, comme sur le modèle. */
export function CourseTitle({ title }: { title: string }) {
  const m = title.match(/^(.*?\s(?:avec|:)\s)(.+)$/i);
  if (!m) return <>{title}</>;
  return (
    <>
      {m[1]}
      {m[2].split(/(\s*(?:&|et|,)\s*)/).map((part, i) =>
        /^\s*(?:&|et|,)\s*$/.test(part) ? (
          <React.Fragment key={i}>{part}</React.Fragment>
        ) : (
          <span key={i} style={{ color: "#f5c542" }}>
            {part}
          </span>
        ),
      )}
    </>
  );
}

/* ---------------- Décors SVG ---------------- */

export const GoldDefs = () => (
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
export const Backdrop = () => (
  <svg
    width={CERTIFICATE_WIDTH}
    height={CERTIFICATE_HEIGHT}
    viewBox={`0 0 ${CERTIFICATE_WIDTH} ${CERTIFICATE_HEIGHT}`}
    className="absolute inset-0"
    aria-hidden="true"
  >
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
      {Array.from({ length: 4 }).flatMap((_, r) =>
        Array.from({ length: 4 }).map((__, c) => (
          <circle key={`${r}-${c}`} cx={14 + c * 12} cy={584 + r * 12} r="1.6" />
        )),
      )}
    </g>

    {/* vague bas droite */}
    <path d="M640 794 C820 770 1010 684 1123 552 V794 Z" fill="url(#cert-navy)" />
    <path d="M860 794 C960 770 1060 720 1123 660 V794 Z" fill="#4a47c9" opacity="0.3" />
    <path d="M596 794 C800 760 996 670 1123 524" fill="none" stroke="url(#cert-gold)" strokeWidth="11" />
    <path
      d="M552 794 C780 748 984 654 1123 494"
      fill="none"
      stroke="url(#cert-gold)"
      strokeWidth="2.2"
      opacity="0.85"
    />

    {/* cadre or (filet double) */}
    <rect x="12" y="12" width="1099" height="770" rx="10" fill="none" stroke="url(#cert-gold)" strokeWidth="2.4" />
    <rect x="19" y="19" width="1085" height="756" rx="7" fill="none" stroke="#e6c35a" strokeWidth="0.9" opacity="0.8" />
  </svg>
);

/** Demi-couronne de laurier or (miroir pour le côté droit) : tige en arc, feuilles en amande par paires. */
export const Laurel = ({ flip, className }: { flip?: boolean; className: string }) => {
  const P0 = [96, 152],
    P1 = [-14, 92],
    P2 = [64, 8];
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
    <svg
      viewBox="-30 -30 165 200"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden="true"
    >
      <GoldDefs />
      <path
        d={`M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`}
        fill="none"
        stroke="#b9871a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {leaves}
    </svg>
  );
};

/** Sceau or central : dentelure, couronne de lauriers, emblème, nom, 5 étoiles en arc ; rubans marine. */
export const Seal = () => {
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
    return (
      <ellipse
        key={i}
        cx={x.toFixed(1)}
        cy={y.toFixed(1)}
        rx="3"
        ry="7"
        transform={`rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})`}
        fill="#8a6206"
        opacity="0.85"
      />
    );
  });
  const stars = [-2, -1, 0, 1, 2].map((k) => {
    const a = ((90 + k * 14) * Math.PI) / 180;
    return (
      <text
        key={k}
        x={(80 + Math.cos(a) * 33).toFixed(1)}
        y={(80 + Math.sin(a) * 33 + 3).toFixed(1)}
        textAnchor="middle"
        fontSize="8.5"
        fill={NAVY}
      >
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
      <text
        x="80"
        y="100"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="800"
        fontSize="8.8"
        fill={NAVY}
      >
        SEN AURA TECH
      </text>
      {stars}
    </svg>
  );
};

/** Rosette or (bas droite) : icône du domaine de la formation. */
export const Rosette = ({
  icon: Icon,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; color?: string }>;
}) => (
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
