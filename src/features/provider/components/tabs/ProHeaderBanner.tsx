/**
 * Bandeau de disponibilité du prestataire (affiché sur les demandes et interventions) :
 * interrupteur En ligne / Indisponible enregistré via PUT /api/pro/profile.
 */
import React from "react";
import { Loader2 } from "lucide-react";
import { Badge, cardClass } from "@/shared/ui";

interface ProHeaderBannerProps {
  /** null tant que le serveur n'a pas renvoyé la disponibilité */
  isOnline: boolean | null;
  certified: boolean;
  busy: boolean;
  onToggle: () => void;
}

export const ProHeaderBanner: React.FC<ProHeaderBannerProps> = ({ isOnline, certified, busy, onToggle }) => (
  <div className={`${cardClass} flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between`}>
    <div className="flex items-center gap-3">
      <span
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${isOnline ? "bg-success-500" : "bg-ink-300"}`}
        aria-hidden="true"
      />
      <div>
        <p className="text-[14.5px] font-semibold text-navy-900">
          {isOnline ? "Vous êtes disponible" : isOnline === false ? "Vous êtes indisponible" : "Disponibilité"}
        </p>
        <p className="text-[13px] text-ink-600">
          {isOnline
            ? "Les clients peuvent vous solliciter pour de nouvelles interventions."
            : "Activez votre disponibilité pour recevoir des demandes."}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-3">
      {certified ? (
        <Badge tone="success">Prestataire certifié</Badge>
      ) : (
        <Badge tone="warning">En attente d'agrément</Badge>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={!!isOnline}
        aria-label="Disponible pour de nouvelles interventions"
        onClick={onToggle}
        disabled={busy || isOnline === null}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${isOnline ? "bg-navy-900" : "bg-ink-200"}`}
      >
        <span
          className={`absolute left-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-card transition-transform ${isOnline ? "translate-x-5" : ""}`}
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin text-navy-900" aria-hidden="true" />}
        </span>
      </button>
    </div>
  </div>
);
