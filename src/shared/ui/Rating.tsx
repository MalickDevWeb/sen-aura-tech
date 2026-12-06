/**
 * Note sur 5 avec étoiles. Sans aucun avis (`count === 0`) : pastille « Nouveau », et non « 0.0 » avec cinq étoiles
 * vides (qui se lit comme une mauvaise note). `count` absent : simple note (ex. un avis isolé).
 */
import React from "react";

export const Rating: React.FC<{ value: number; count?: number; className?: string }> = ({
  value,
  count,
  className = "",
}) => {
  if (count === 0) {
    return (
      <span className={`inline-flex items-center text-[12.5px] ${className}`} aria-label="Nouveau : aucun avis">
        <span className="rounded-full border border-gold-200 bg-gold-50 px-2 py-0.5 text-[11.5px] font-semibold text-gold-700">
          Nouveau
        </span>
      </span>
    );
  }
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const full = Math.round(v);
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12.5px] text-ink-600 ${className}`}
      aria-label={`Note ${v.toFixed(1)} sur 5${count !== undefined ? `, ${count} avis` : ""}`}
    >
      <span aria-hidden="true" className="tracking-[-0.05em]">
        <span className="text-gold-500">{"★".repeat(full)}</span>
        <span className="text-ink-200">{"★".repeat(5 - full)}</span>
      </span>
      <span className="font-semibold text-navy-900">{v.toFixed(1)}</span>
      {count !== undefined && <span>({count} avis)</span>}
    </span>
  );
};
