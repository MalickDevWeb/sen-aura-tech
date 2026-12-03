import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/shared/ui";

interface SkillsFieldProps {
  skills: string[];
  onChange: (next: string[]) => void;
  error?: string;
}

/** Liste de compétences : ajout (bouton ou Entrée) et retrait. */
export const SkillsField: React.FC<SkillsFieldProps> = ({ skills, onChange, error }) => {
  const [newSkill, setNewSkill] = useState("");
  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !skills.includes(s)) onChange([...skills, s]);
    setNewSkill("");
  };
  return (
    <div>
      <p className="mb-1 text-[13px] font-semibold text-navy-900">Compétences</p>
      {skills.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {skills.map((s) => (
            <li
              key={s}
              className="inline-flex items-center gap-1 rounded-full bg-navy-50 py-1 pl-3 pr-1 text-[12.5px] font-semibold text-navy-800"
            >
              {s}
              <button
                type="button"
                onClick={() => onChange(skills.filter((x) => x !== s))}
                aria-label={`Retirer ${s}`}
                className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-navy-100"
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill();
            }
          }}
          aria-label="Nouvelle compétence"
          name="skills"
          maxLength={60}
          aria-invalid={!!error || undefined}
          placeholder="Ex : Fibre FTTH, onduleur hybride…"
          className="h-11 min-w-0 flex-1 rounded-xl border border-ink-200 bg-white px-4 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
        />
        <Button variant="outline" onClick={addSkill} icon={<Plus className="h-4 w-4" />}>
          Ajouter
        </Button>
      </div>
      {error && (
        <p className="mt-1.5 text-[12.5px] font-medium text-danger-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
