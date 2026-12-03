import React from "react";

/** Silhouette simplifiée de l'Afrique (décor). Couleur via `currentColor`. */
export const AfricaOutline: React.FC<{ className?: string; filled?: boolean }> = ({
  className = "",
  filled = true,
}) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
    <path
      d="M27 9 L35 5 L45 6 L53 5 L60 9 L68 11 L72 14 L75 21 L79 28 L83 34 L89 37 L96 38 L93 46 L87 53 L81 61 L79 69 L75 77 L70 85 L63 92 L56 96 L50 95 L47 89 L44 80 L42 71 L41 63 L43 57 L41 51 L36 47 L29 47 L22 46 L15 43 L9 38 L5 31 L6 24 L10 18 L16 13 L21 11 Z"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 0.8}
      strokeLinejoin="round"
    />
    <path
      d="M86 74 L89 71 L90 77 L87 85 L84 83 Z"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 0.8}
    />
  </svg>
);
