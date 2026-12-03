/** Certificat officiel : lauriers, sceau et rosette. */
import React from "react";
import { NAVY } from "./theme";
import { GoldDefs } from "./backdrop";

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
