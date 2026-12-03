/**
 * Tuile d'icône officielle (fond marine clair, icône marine ; au survol d'un parent « group » : fond marine, icône or).
 * Même rendu sur l'accueil, les menus, les pages de pôle et les cartes d'offre.
 */
import React from "react";
import type { LucideIcon } from "lucide-react";

const SIZES = {
  sm: { box: "h-9 w-9 rounded-xl", icon: "h-[18px] w-[18px]" },
  md: { box: "h-12 w-12 rounded-2xl sm:h-14 sm:w-14", icon: "h-6 w-6 sm:h-7 sm:w-7" },
  lg: { box: "h-14 w-14 rounded-2xl lg:h-16 lg:w-16", icon: "h-7 w-7 lg:h-8 lg:w-8" },
} as const;

export const ICON_STROKE = 1.8;

export const IconTile: React.FC<{
  icon: LucideIcon;
  size?: keyof typeof SIZES;
  tone?: "light" | "strong";
  className?: string;
}> = ({ icon: Icon, size = "md", tone = "light", className = "" }) => (
  <span
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center transition-colors duration-300 ${SIZES[size].box} ${
      tone === "strong"
        ? "bg-navy-900 text-gold-500"
        : "bg-navy-50 text-navy-900 group-hover:bg-navy-900 group-hover:text-gold-500"
    } ${className}`}
  >
    <Icon className={SIZES[size].icon} strokeWidth={ICON_STROKE} />
  </span>
);
