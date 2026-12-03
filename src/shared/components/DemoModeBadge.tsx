/**
 * Indicateur discret « Mode démo » : visible seulement quand le site tourne sur le faux serveur
 * (NEXT_PUBLIC_API_MODE=mock). Un clic propose de réinitialiser les données de démonstration.
 */
import React, { useState } from "react";
import { FlaskConical } from "lucide-react";
import { IS_MOCK_API, resetDemoData } from "@/services/api";
import { ConfirmDialog } from "@/shared/overlays/Dialog";

interface DemoModeBadgeProps {
  /** `onDark` : sur fond marine (pied de page public). */
  variant?: "default" | "onDark";
  /** `sm` : version compacte (barre supérieure des espaces connectés). */
  size?: "sm" | "md";
  className?: string;
}

export const DemoModeBadge: React.FC<DemoModeBadgeProps> = ({ variant = "default", size = "md", className = "" }) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  if (!IS_MOCK_API) return null;

  const tone =
    variant === "onDark"
      ? "border-gold-500/40 bg-gold-500/10 text-gold-400 hover:bg-gold-500/20"
      : "border-gold-200 bg-gold-50 text-gold-800 hover:bg-gold-100";

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        title="Données simulées dans ce navigateur : aucun backend n'est contacté. Cliquer pour réinitialiser."
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-semibold transition-colors ${
          size === "sm" ? "px-2 py-px text-[11px]" : "px-2.5 py-0.5 text-[12px]"
        } ${tone} ${className}`}
      >
        <FlaskConical className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
        Mode démo
      </button>
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Réinitialiser les données de démonstration ?"
        message="Comptes de test, catalogue, commandes et configuration reviennent à leur état initial. Vous serez déconnecté."
        confirmLabel="Réinitialiser"
        danger
        loading={resetting}
        onConfirm={async () => {
          setResetting(true);
          await resetDemoData();
          window.location.assign("/");
        }}
      />
    </>
  );
};
