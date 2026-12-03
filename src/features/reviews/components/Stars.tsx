/** Étoiles : affichage d'une note (lecture) et choix d'une note (formulaire, accessible au clavier). */
import React, { useId } from "react";
import { Star } from "lucide-react";

export const StarRating: React.FC<{ value: number; size?: number; className?: string; label?: string }> = ({
  value,
  size = 16,
  className = "",
  label,
}) => (
  <span
    className={`inline-flex items-center gap-0.5 ${className}`}
    role="img"
    aria-label={label ?? `${value.toLocaleString("fr-FR")} sur 5`}
  >
    {[1, 2, 3, 4, 5].map((n) => {
      const fill = Math.max(0, Math.min(1, value - (n - 1)));
      return (
        <span key={n} className="relative inline-block" style={{ width: size, height: size }} aria-hidden="true">
          <Star className="absolute inset-0 text-ink-300" style={{ width: size, height: size }} />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
            <Star className="fill-gold-500 text-gold-500" style={{ width: size, height: size }} />
          </span>
        </span>
      );
    })}
  </span>
);

const WORDS = ["", "Très décevant", "Décevant", "Correct", "Bien", "Excellent"];

/** Choix d'une note de 1 à 5 (groupe de boutons radio). */
export const StarInput: React.FC<{
  value: number;
  onChange: (v: number) => void;
  label: string;
  size?: number;
  error?: string;
}> = ({ value, onChange, label, size = 30, error }) => {
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-1.5 text-[13.5px] font-semibold text-navy-900">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} sur 5 — ${WORDS[n]}`}
            onClick={() => onChange(n)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") onChange(Math.min(5, (value || 0) + 1));
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") onChange(Math.max(1, (value || 1) - 1));
            }}
            className="rounded-md p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-gold-500"
          >
            <Star
              className={n <= value ? "fill-gold-500 text-gold-500" : "text-ink-300"}
              style={{ width: size, height: size }}
            />
          </button>
        ))}
        {value > 0 && <span className="ml-2 text-[13px] font-semibold text-ink-600">{WORDS[value]}</span>}
      </div>
      {error && <p className="mt-1 text-[12.5px] text-danger-500">{error}</p>}
    </div>
  );
};
