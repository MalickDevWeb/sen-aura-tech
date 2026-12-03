import React from "react";
import { Badge } from "@/shared/ui/Badge";

/** Confettis aux couleurs de la charte (or, marine, vert Sénégal). */
export const AUTH_CONFETTI_COLORS = ["#F4B917", "#082850", "#00853F", "#FBD14D"];

/** Lien texte des formulaires d'authentification (« Code PIN oublié ? », « Créer un compte »). */
export const authLinkClass =
  "rounded-sm text-[13.5px] font-semibold text-navy-700 underline-offset-4 hover:text-navy-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

/** Aide sous le champ téléphone : compteur de chiffres + opérateur détecté. */
export const PhoneHint: React.FC<{ digits: number; carrier: { name: string; color: string } | null }> = ({
  digits,
  carrier,
}) => (
  <span className="flex items-center justify-between gap-2">
    <span>{digits}/9 chiffres</span>
    {carrier && (
      <Badge tone="neutral">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: carrier.color }} aria-hidden="true" />
        {carrier.name}
      </Badge>
    )}
  </span>
);
