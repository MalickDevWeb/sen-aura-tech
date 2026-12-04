/** Bouton « Personnaliser » d'un service (comme le lien « Réglages » d'une extension WordPress). */
import React from "react";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { Button } from "@/shared/ui";
import { useSettingsNav, type SettingsTarget } from "../SettingsNavContext";

export const CustomizeButton: React.FC<{ target: SettingsTarget; label: string }> = ({ target, label }) => {
  const open = useSettingsNav();
  if (!open) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      icon={<SlidersHorizontal className="h-4 w-4" />}
      aria-label={`Personnaliser : ${label}`}
      onClick={() => open(target)}
    >
      <span className="hidden sm:inline">Personnaliser</span>
    </Button>
  );
};

/** Liens « Autres réglages » en bas d'un groupe. */
export const SettingsLinks: React.FC<{ links: (SettingsTarget & { label: string })[] }> = ({ links }) => {
  const open = useSettingsNav();
  if (!open || !links.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {links.map((l) => (
        <Button
          key={`${l.section}-${l.tab ?? ""}`}
          size="sm"
          variant="outline"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => open(l)}
        >
          {l.label}
        </Button>
      ))}
    </div>
  );
};
