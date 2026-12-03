/**
 * Actions de la barre supérieure de l'espace connecté : devise et assistant IA.
 * (Le sélecteur de profil est le ProfileSwitcher existant.)
 */
import React from "react";
import { Bot } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";

export const CurrencyToggle: React.FC<{ currency: "FCFA" | "EUR"; setCurrency: (c: "FCFA" | "EUR") => void }> = ({
  currency,
  setCurrency,
}) => (
  <div
    role="group"
    aria-label="Devise d'affichage"
    className="inline-flex h-10 items-center rounded-full border border-ink-200 bg-white p-1"
  >
    {(["FCFA", "EUR"] as const).map((c) => (
      <button
        key={c}
        type="button"
        aria-pressed={currency === c}
        onClick={() => setCurrency(c)}
        className={`h-8 rounded-full px-3 text-[12.5px] font-bold transition-colors ${currency === c ? "bg-navy-900 text-on-strong" : "text-ink-600 hover:text-navy-900"}`}
      >
        {c === "EUR" ? "EUR €" : c}
      </button>
    ))}
  </div>
);

/** Masqué quand l'assistant est désactivé (Admin → Pilotage du site). */
export const AiAssistantButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const config = useSystemConfig();
  if (!isModuleOn(config, "aiAssistant")) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      title="Assistant SEN AURA AI"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-200 bg-white px-3 text-[13px] font-semibold text-navy-900 hover:bg-ink-100"
    >
      <Bot className="h-4 w-4 text-gold-600" />
      <span className="hidden xl:inline">Assistant IA</span>
    </button>
  );
};
