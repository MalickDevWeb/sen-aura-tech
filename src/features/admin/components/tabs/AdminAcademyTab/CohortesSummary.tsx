import React from "react";
import type { DisponibiliteFormationDto } from "@/services/api/endpoints/academyCohortes";

export const CohortesSummary: React.FC<{ dispo: DisponibiliteFormationDto }> = ({ dispo }) => (
  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
    {[
      ["Capacité max", dispo.capaciteMax ?? "Illimitée", "bg-navy-50 text-navy-900"],
      ["Confirmés réels", dispo.confirmes, "bg-navy-50 text-navy-900"],
      ["Places réservées", dispo.placesReservees, "bg-gold-50 text-navy-900"],
      ["Places restantes", dispo.placesRestantes ?? "∞", "bg-emerald-50 text-emerald-700"],
      ["Liste d'attente", dispo.listeAttenteCount, "bg-amber-50 text-amber-800"],
    ].map(([label, value, className]) => (
      <div key={String(label)} className={`rounded-xl p-3 ${className}`}>
        <div className="text-xs text-ink-500">{label}</div>
        <div className="text-lg font-bold">{value}</div>
      </div>
    ))}
  </div>
);
