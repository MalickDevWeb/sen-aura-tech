/** Choix de la spécialité de la réalisation. */
import React from "react";
import { Check } from "lucide-react";
import { Card } from "@/shared/ui";
import { SPECIALTIES } from "./MediaSlot";

export const SpecialtyPicker: React.FC<{ specialty: string; setSpecialty: (name: string) => void }> = ({
  specialty,
  setSpecialty,
}) => (
  <Card as="section" padding="lg">
    <h3 className="text-[16px] font-bold text-navy-900">Spécialité</h3>
    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {SPECIALTIES.map(({ name, icon: Icon }) => {
        const active = specialty === name;
        return (
          <button
            key={name}
            type="button"
            aria-pressed={active}
            onClick={() => setSpecialty(name)}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13.5px] font-semibold transition-colors ${
              active ? "border-navy-900 bg-navy-50 text-navy-900" : "border-ink-200 text-ink-700 hover:bg-ink-50"
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? "text-gold-600" : "text-ink-500"}`} aria-hidden="true" />
            <span className="min-w-0 flex-1">{name}</span>
            {active && <Check className="h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  </Card>
);
