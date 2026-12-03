/** Champs de liste des paramètres : liste libre de valeurs, choix multiple parmi une liste fixe. */
import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Field, inputClass } from "@/shared/ui";

/* ---------------- Liste libre de valeurs (technologies…) ---------------- */
export const ListInput: React.FC<{
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}> = ({ label, hint, value, onChange, placeholder }) => {
  const [draft, setDraft] = useState("");
  const items = Array.isArray(value) ? value : [];
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft("");
  };
  return (
    <Field label={label} hint={hint}>
      {(id, d) => (
        <div>
          <div className="flex gap-2">
            <input
              id={id}
              aria-describedby={d}
              value={draft}
              placeholder={placeholder ?? "Ajouter une valeur"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              className={inputClass}
            />
            <Button variant="soft" size="md" icon={<Plus className="h-4 w-4" />} onClick={add} disabled={!draft.trim()}>
              Ajouter
            </Button>
          </div>
          {items.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {items.map((t) => (
                <li
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-[13px] font-medium text-navy-900"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x !== t))}
                    aria-label={`Retirer ${t}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100 hover:text-danger-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
};

/* ---------------- Choix multiple parmi une liste fixe (régions…) ---------------- */
export const MultiChoice: React.FC<{
  label: string;
  hint?: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}> = ({ label, hint, options, value, onChange }) => {
  const selected = Array.isArray(value) ? value : [];
  return (
    <fieldset>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-[13px] font-semibold text-navy-900">
          {label}{" "}
          <span className="font-normal text-ink-500">
            ({selected.length}/{options.length})
          </span>
        </legend>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => onChange([...options])}>
            Tout
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            Aucune
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? selected.filter((x) => x !== o) : [...selected, o])}
              className={`inline-flex h-9 items-center rounded-full px-4 text-[13px] font-semibold transition-colors ${
                on ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-100"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {hint && <p className="mt-2 text-[12.5px] text-ink-600">{hint}</p>}
    </fieldset>
  );
};
