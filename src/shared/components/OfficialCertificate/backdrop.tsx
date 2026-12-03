/** Certificat officiel : dégradés or / marine partagés et fond pleine page. */
import { CERTIFICATE_HEIGHT, CERTIFICATE_WIDTH, NAVY, NAVY_DEEP } from "./theme";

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
